const bcrypt = require('bcrypt');
const { db } = require('../db');
const dotenv = require('dotenv');
const {
    sanitizeInput,
    validateRequired,
    validateEmail,
    validatePassword
} = require('../utils/validators');
const signToken = require('../utils/signToken')

dotenv.config();


//HOSTING
let cookieSameSite = 'lax';
let cookieSecure = false;
if (process.env.NODE_ENV === 'production') {
    cookieSameSite = 'none';
    cookieSecure = true;
}
//HOSTING


const registerUser = async (req, res) => {
    const { username, email, password, role, centerName, address, phone } = req.body;

    const requestedRole = role || 'user';

    if (requestedRole !== 'user' && requestedRole !== 'serviceCenter') {
        return res.status(400).json({
            message: 'Role must be user or serviceCenter'
        });
    }

    const cleanUsername = sanitizeInput(username);
    const cleanEmail = sanitizeInput(email);

    const cleanPassword = password;

    const requiredError = validateRequired(
        {
            username: cleanUsername,
            email: cleanEmail,
            password: cleanPassword
        },
        ['username', 'email', 'password']
    );

    if (requiredError) {
        return res.status(400).json({
            message: requiredError
        });
    }

    const emailError = validateEmail(cleanEmail);

    if (emailError) {
        return res.status(400).json({
            message: emailError
        });
    }

    const passwordError = validatePassword(cleanPassword);

    if (passwordError) {
        return res.status(400).json({
            message: passwordError
        });
    }

    // Service centers have to also send their center's information for registration
    if (requestedRole === 'serviceCenter') {
        const centerError = validateRequired(
            { centerName, address, phone },
            ['centerName', 'address', 'phone']
        );

        if (centerError) {
            return res.status(400).json({
                message: centerError
            });
        }
    }

    // New service centers have to wait for admin approval
    let accountRole;
    if (requestedRole === 'serviceCenter') {
        accountRole = 'pendingServiceCenter';
    } else {
        accountRole = 'user';
    }

    try {
        const hashedPassword = await bcrypt.hash(cleanPassword, 12);

        const query = `
            INSERT INTO USERS (USERNAME, EMAIL, PASSWORD, ROLE)
            VALUES (?, ?, ?, ?)
        `;

        const [result] = await db.query(query, [
            cleanUsername,
            cleanEmail,
            hashedPassword,
            accountRole
        ]);

        if (requestedRole === 'serviceCenter') {
            const centerQuery = `
                INSERT INTO SERVICECENTERS (OWNERID, NAME, ADDRESS, PHONE)
                VALUES (?, ?, ?, ?)
            `;

            await db.query(centerQuery, [
                result.insertId,
                centerName.trim(),
                address.trim(),
                phone.trim()
            ]);
        }

        const token = signToken(result.insertId, accountRole);

        res.cookie('jwt', token, {
            httpOnly: true,
            secure: cookieSecure,
            sameSite: cookieSameSite,
            maxAge: 60 * 60 * 1000 // 1 hour
        });

        let message;
        if (requestedRole === 'serviceCenter') {
            message = 'Service center registered, waiting for admin approval';
        } else {
            message = 'User registered successfully';
        }

        return res.status(201).json({
            message: message,
            role: accountRole,
            token: token
        });

    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                message: 'Email already exists'
            });
        }

        return res.status(500).json({
            message: 'Registration error'
        });
    }
};

const loginUser = async (req, res) => {
    const { email, password } = req.body;

    const cleanEmail = sanitizeInput(email);

    if (!cleanEmail || !password) {
        return res.status(400).json({
            message: 'Email and password needed.'
        });
    }

    const query = `
        SELECT * FROM USERS WHERE EMAIL = ?
    `;

    try {
        const [users] = await db.query(query, [
            cleanEmail
        ]);

        if (users.length === 0) {
            return res.status(401).json({
                message: 'Invalid email or password.'
            });
        }

        const user = users[0];

        const isMatch = await bcrypt.compare(
            password,
            user.PASSWORD
        );

        if (!isMatch) {
            return res.status(401).json({
                message: 'Invalid email or password.'
            });
        }

        const token = signToken(user.ID, user.ROLE);

        res.cookie('jwt', token, {
            httpOnly: true,
            secure: cookieSecure,
            sameSite: cookieSameSite,
            maxAge: 60 * 60 * 1000 // 1 hour
        });

        return res.status(200).json({
            message: 'User logged in successfully',
            user: {
                id: user.ID,
                username: user.USERNAME,
                email: user.EMAIL,
                role: user.ROLE
            }
        });

    } catch (error) {
        return res.status(500).json({
            message: 'Login not successful.'
        });
    }
};

const logoutUser = (req, res) => {
    res.clearCookie('jwt', {
        httpOnly: true,
        secure: cookieSecure,
        sameSite: cookieSameSite,
    });

    return res.status(200).json({
        message: 'User logged out.'
    });
}

// this means the user is logged in and we can get their info
const getCurrentUser = async (req, res) => {
    try {
        const query = `SELECT ID, USERNAME, EMAIL, ROLE FROM USERS WHERE ID = ?`;
        const [users] = await db.query(query, [req.user.id]);

        if (users.length === 0) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        return res.status(200).json({
            user: users[0]
        });
    } catch (error) {
        return res.status(500).json({
            message: 'Database error'
        });
    }
};

module.exports = {
    registerUser,
    loginUser,
    logoutUser,
    getCurrentUser
};

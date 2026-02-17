// Password validation utility (Simpler rules: 6 chars, Upper, Lower)
function validatePassword(password) {
    if (!password || typeof password !== 'string') {
        return {
            valid: false,
            message: 'Password is required'
        };
    }

    const minLength = 6;

    if (password.length < minLength) {
        return {
            valid: false,
            message: `Password must be at least ${minLength} characters`
        };
    }

    if (!/[A-Z]/.test(password)) {
        return {
            valid: false,
            message: 'Password must contain at least one uppercase letter'
        };
    }

    if (!/[a-z]/.test(password)) {
        return {
            valid: false,
            message: 'Password must contain at least one lowercase letter'
        };
    }

    return {
        valid: true,
        message: 'Password is valid'
    };
}

module.exports = { validatePassword };

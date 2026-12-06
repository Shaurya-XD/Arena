import argon2 from "argon2";

const options = {
    type: argon2.argon2id,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1
};

export const hashPassword = async (password) => {
    return argon2.hash(password, options);
};

export const verifyPassword = async (hash, password) => {
    return argon2.verify(hash, password);
};
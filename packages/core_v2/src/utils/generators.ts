export function uuid(): string {
    if (typeof crypto !== "undefined" && crypto.randomUUID) {
        return crypto.randomUUID();
    }
    throw new Error("crypto.randomUUID() is not defined");
}

export function getDate() {
    return new Date();
}

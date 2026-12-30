export type ErrorType =
    | "ID_EXISTS"
    | "INVALID_ITEM"
    | "ADD_FAILED"
    | "UPDATE_FAILED"
    | "DELETE_FAILED"
    | "OVERWRITE_RELATION"
    | "NOT_FOUND"
    | "GET_FAILED"
    | "EXPORT"
    /**
     * The given transaction is invalid for the store it is trying to access
     */
    | "INVALID_TX"
    /**
     * The database is not found
     */
    | "NO_DB"
    | "CUSTOM"
    | "INVALID_CONFIG"
    | "ASSERTION_FAILED"
    | "IMPORT_FAILED"
    | "OPEN_CURSOR"
    | "SERIALIZATION_FAILED"
    | "DESERIALIZATION_FAILED"
    | "TYPE_ERROR"
    | "UNKNOWN";

export class StoreError<T extends ErrorType> extends Error {
    public readonly code: T;
    constructor(code: T, message: string) {
        super(`(${code}) ${message}`);
        this.code = code;
    }
}
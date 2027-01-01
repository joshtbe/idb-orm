import { IDBSchema, IndexedDbStorable } from "../validator";

export abstract class Validated<T extends IndexedDbStorable> {
    declare readonly "~type": T;

    constructor(readonly schema: IDBSchema<T>) {}

    isValid(value: unknown): value is T {
        return this.schema.validate(value);
    }
}

export class InputValidated<
    TIn extends IndexedDbStorable,
    TOut extends IndexedDbStorable,
> extends Validated<TOut> {
    declare readonly "~input": TIn;

    constructor(input: IDBSchema<TIn>, output: IDBSchema<TOut>) {
        
    }
}

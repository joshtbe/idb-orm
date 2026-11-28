export interface FieldBase<T extends string> {
    _brand: T;
}
export type NoBrand<T extends FieldBase<string>> = Omit<T, "_brand">;

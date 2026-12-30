import { If, IsDefined, IsNever, IsUnknown, Or } from "./util-types";

export interface Defaulted {
    hasDefault: boolean;
}

export interface DefaultInput<TOut> {
    defaultValue?: TOut;
}

type HasUndefined<T> = undefined extends T ? true : false;

export type HasDefault<T> = If<
    Or<IsNever<T>, HasUndefined<T>>,
    false,
    T extends DefaultInput<infer Out>
        ? If<
              Or<HasUndefined<T["defaultValue"]>, IsUnknown<Out>>,
              false,
              IsDefined<Out>
          >
        : false
>;

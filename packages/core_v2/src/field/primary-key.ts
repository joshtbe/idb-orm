import { Defaulted, DefaultInput, HasDefault } from "../defaulted";
import {
  DateType,
  NumberType,
  StringType,
  Tag,
  TypeTag,
  ValidPrimaryKey,
} from "../typing";
import { getDate, uuid } from "../utils";

export const generatorMap = {
  [Tag.NUMBER]: {
    autoIncrement: null,
    now: Date.now,
  },
  [Tag.STRING]: {
    UUIDv4: uuid,
  },
  [Tag.DATE]: {
    now: getDate,
  },
} as const;

export type GeneratorMap = typeof generatorMap;
type GeneratorKeys<T extends keyof GeneratorMap> = Extract<
  keyof GeneratorMap[T],
  string
>;

type PrimaryKeyToTag<T extends ValidPrimaryKey> = T extends number
  ? NumberType
  : T extends string
    ? StringType
    : T extends Date
      ? DateType
      : never;

export interface PrimaryKeyDefinition extends Defaulted {
  type: ValidPrimaryKey;
}

type PrimaryKeyDefault<T extends ValidPrimaryKey> =
  | (() => T)
  | GeneratorKeys<PrimaryKeyToTag<T>["tag"]>;

export interface PrimaryKeyInput<
  I extends ValidPrimaryKey,
> extends DefaultInput<PrimaryKeyDefault<I>> {
  tag: TypeTag<I>;
}

export class PrimaryKey<T extends PrimaryKeyDefinition = PrimaryKeyDefinition> {
  readonly tag: PrimaryKeyToTag<T["type"]>;
  readonly generator?: PrimaryKeyDefault<T["type"]>;
  readonly hasDefault: T["hasDefault"];

  protected readonly autoIncrementData?: {
    loaded: boolean;
    value: number;
  };

  constructor(input: PrimaryKeyInput<T["type"]>) {
    this.tag = input.tag as PrimaryKeyToTag<T["type"]>;
    this.generator = input.defaultValue;
    this.hasDefault = !!input.defaultValue;
    if (this.generator) {
      if (typeof this.generator === "string") {
        if (!Object.hasOwn(generatorMap[this.tag.tag], this.generator)) {
          throw new Error(
            "Type mismatch between primary key type and generator function.",
          );
        } else if (this.generator === "autoIncrement") {
          this.autoIncrementData = {
            loaded: false,
            value: -1,
          };
        }
      }
    }
  }

  default(gen: PrimaryKeyDefault<T["type"]>) {
    return PrimaryKey.create(this.tag as TypeTag<T["type"]>, {
      defaultValue: gen,
    });
  }

  static create<
    I extends ValidPrimaryKey,
    T extends Omit<PrimaryKeyInput<I>, "tag">,
  >(tag: TypeTag<I>, input: T) {
    return new PrimaryKey<{
      type: I;
      hasDefault: HasDefault<T>;
    }>({ tag, ...input });
  }
}

export type PrimaryKeyFields<T> = Extract<
  keyof {
    [K in keyof T as T[K] extends PrimaryKey ? K : never]: true;
  },
  string
>;

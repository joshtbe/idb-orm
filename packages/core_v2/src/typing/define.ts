import {
    ArrayType,
    TypeTag,
    BigintType,
    BooleanType,
    DateType,
    InstanceOfType,
    MapType,
    NullType,
    NumberType,
    ObjectType,
    OptionalType,
    RecordType,
    RequiredType,
    SetType,
    StringType,
    Tag,
    UndefinedType,
    UnionType,
    ValidType,
} from "./types";
import { Dict } from "../util-types";
import { IndexedDbStorable, ValidConstructors } from "./storeable";

function helper<T extends ValidType>(obj: Omit<T, "~type">): T {
    return obj as T;
}

export default {
    // "Primitive" types
    number() {
        return helper<NumberType>({ tag: Tag.NUMBER });
    },
    string() {
        return helper<StringType>({ tag: Tag.STRING });
    },
    boolean() {
        return helper<BooleanType>({ tag: Tag.BOOLEAN });
    },
    null() {
        return helper<NullType>({ tag: Tag.NULL });
    },
    undefined() {
        return helper<UndefinedType>({ tag: Tag.UNDEFINED });
    },
    bigint() {
        return helper<BigintType>({ tag: Tag.BIGINT });
    },
    date() {
        return helper<DateType>({ tag: Tag.DATE });
    },

    // Complex types
    array<T extends TypeTag>(of: T) {
        return helper<ArrayType<T>>({ tag: Tag.ARRAY, of });
    },
    set<T extends TypeTag>(of: T) {
        return helper<SetType<T>>({ tag: Tag.SET, of });
    },
    map<K extends TypeTag, V extends TypeTag>(key: K, value: V) {
        return helper<MapType<K, V>>({ tag: Tag.MAP, key, value });
    },
    record<K extends StringType | NumberType, V extends TypeTag>(
        key: K,
        value: V,
    ) {
        return helper<RecordType<K, V>>({ tag: Tag.RECORD, key, value });
    },
    object<T extends Dict<TypeTag>>(props: T) {
        return helper<ObjectType<T>>({ tag: Tag.OBJECT, props });
    },
    union<const T extends TypeTag[]>(options: T) {
        return helper<UnionType<T>>({ tag: Tag.UNION, options });
    },
    instanceOf<T extends ValidConstructors>(ctor: T) {
        return helper<
            InstanceOfType<
                InstanceType<T> extends IndexedDbStorable
                    ? InstanceType<T>
                    : any
            >
        >({
            tag: Tag.INSTANCEOF,
            ctor: ctor as any,
        });
    },
    optional<T extends TypeTag>(of: T) {
        return helper<OptionalType<T>>({
            tag: Tag.OPTIONAL,
            of,
        });
    },
    required<T extends TypeTag>(of: T) {
        return helper<RequiredType<T>>({
            tag: Tag.REQUIRED,
            of,
        });
    },
};

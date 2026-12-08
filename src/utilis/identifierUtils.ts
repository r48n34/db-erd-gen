/**
 * Postgres identifiers are far more permissive than JavaScript / TypeScript
 * ones: "user-id", "my table" or "1st_value" are all legal column or table
 * names, but none of them can be emitted verbatim as an identifier.
 *
 * Every generator used to interpolate the raw name, which produced output that
 * could not be parsed. These helpers keep the generated code valid while
 * preserving the real database name.
 */

const IDENTIFIER_PATTERN = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

// Generators convert the same handful of table / column names over and over
// (once per column for references), so the results are memoised.
const identifierCache = new Map<string, string>();
const pascalCache = new Map<string, string>();
const propertyKeyCache = new Map<string, string>();

/** True when `name` can be written as a bare JS / TS identifier. */
export function isValidIdentifier(name: string): boolean {
    return IDENTIFIER_PATTERN.test(name);
}

/**
 * Turn any string into a valid JS / TS identifier by replacing the offending
 * characters with underscores and prefixing a leading digit.
 */
export function toIdentifier(name: string): string {
    const cached = identifierCache.get(name);
    if (cached !== undefined) {
        return cached;
    }

    let result = name.replace(/[^A-Za-z0-9_$]/g, "_");

    if (result === "") {
        result = "_";
    }
    else if (!/^[A-Za-z_$]/.test(result)) {
        result = "_" + result;
    }

    identifierCache.set(name, result);

    return result;
}

/** PascalCase variant used for generated type and model names. */
export function toPascalIdentifier(name: string): string {
    const cached = pascalCache.get(name);
    if (cached !== undefined) {
        return cached;
    }

    const identifier = toIdentifier(name);
    const pascal = identifier.charAt(0).toUpperCase() + identifier.slice(1);

    pascalCache.set(name, pascal);

    return pascal;
}

/**
 * Object property keys accept reserved words but need quoting when they are not
 * identifiers, so `{ "user-id": number }` stays valid while keeping the
 * original column name.
 */
export function toPropertyKey(name: string): string {
    const cached = propertyKeyCache.get(name);
    if (cached !== undefined) {
        return cached;
    }

    const key = isValidIdentifier(name) ? name : JSON.stringify(name);
    propertyKeyCache.set(name, key);

    return key;
}

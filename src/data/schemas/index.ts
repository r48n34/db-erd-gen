import { Table } from "../../interface/inputData";

/**
 * Ready-made schemas for the template gallery.
 *
 * Every table name is unique inside its template, every `foreignTo` points at a
 * table and column that exists, and the column `id`s are deterministic so a
 * template loads into exactly the same scheme on every machine (which also lets
 * the JSON export of a template be compared in tests).
 */
export interface SchemaTemplate {
    id: string
    name: string
    description: string
    tables: Table[]
}

/** Grid the templates are laid out on, so the canvas opens on a tidy diagram. */
const COLUMN_STEP = 400;
const ROW_STEP = 420;
const ORIGIN_X = 80;
const ORIGIN_Y = 80;

function gridPosition(column: number, row: number) {
    return {
        x: ORIGIN_X + column * COLUMN_STEP,
        y: ORIGIN_Y + row * ROW_STEP,
    };
}

function columnId(templateId: string, tableName: string, columnName: string) {
    return `${templateId}_${tableName}_${columnName}`;
}

const blog: Table[] = [
    {
        name: "users",
        position: gridPosition(0, 0),
        columns: [
            { id: columnId("blog", "users", "id"), name: "id", dataType: "serial", isPrimaryKey: true, notNull: true },
            { id: columnId("blog", "users", "email"), name: "email", dataType: "varchar", isPrimaryKey: false, notNull: true, unique: true },
            { id: columnId("blog", "users", "display_name"), name: "display_name", dataType: "varchar", isPrimaryKey: false, notNull: false },
            { id: columnId("blog", "users", "created_at"), name: "created_at", dataType: "timestamp", isPrimaryKey: false, notNull: false },
        ],
    },
    {
        name: "posts",
        position: gridPosition(1, 0),
        columns: [
            { id: columnId("blog", "posts", "id"), name: "id", dataType: "serial", isPrimaryKey: true, notNull: true },
            { id: columnId("blog", "posts", "author_id"), name: "author_id", dataType: "integer", isPrimaryKey: false, notNull: true, foreignTo: { name: "users", column: "id" } },
            { id: columnId("blog", "posts", "title"), name: "title", dataType: "varchar", isPrimaryKey: false, notNull: true },
            { id: columnId("blog", "posts", "body"), name: "body", dataType: "text", isPrimaryKey: false, notNull: false },
            { id: columnId("blog", "posts", "is_published"), name: "is_published", dataType: "boolean", isPrimaryKey: false, notNull: true },
        ],
    },
    {
        name: "comments",
        position: gridPosition(2, 0),
        columns: [
            { id: columnId("blog", "comments", "id"), name: "id", dataType: "serial", isPrimaryKey: true, notNull: true },
            { id: columnId("blog", "comments", "post_id"), name: "post_id", dataType: "integer", isPrimaryKey: false, notNull: true, foreignTo: { name: "posts", column: "id" } },
            { id: columnId("blog", "comments", "author_id"), name: "author_id", dataType: "integer", isPrimaryKey: false, notNull: false, foreignTo: { name: "users", column: "id" } },
            { id: columnId("blog", "comments", "body"), name: "body", dataType: "text", isPrimaryKey: false, notNull: true },
        ],
    },
];

const shop: Table[] = [
    {
        name: "customers",
        position: gridPosition(0, 0),
        columns: [
            { id: columnId("shop", "customers", "id"), name: "id", dataType: "serial", isPrimaryKey: true, notNull: true },
            { id: columnId("shop", "customers", "email"), name: "email", dataType: "varchar", isPrimaryKey: false, notNull: true, unique: true },
            { id: columnId("shop", "customers", "full_name"), name: "full_name", dataType: "varchar", isPrimaryKey: false, notNull: true },
            { id: columnId("shop", "customers", "created_at"), name: "created_at", dataType: "timestamp", isPrimaryKey: false, notNull: false },
        ],
    },
    {
        name: "products",
        position: gridPosition(1, 0),
        columns: [
            { id: columnId("shop", "products", "id"), name: "id", dataType: "serial", isPrimaryKey: true, notNull: true },
            { id: columnId("shop", "products", "sku"), name: "sku", dataType: "varchar", isPrimaryKey: false, notNull: true, unique: true },
            { id: columnId("shop", "products", "name"), name: "name", dataType: "varchar", isPrimaryKey: false, notNull: true },
            { id: columnId("shop", "products", "price"), name: "price", dataType: "numeric", isPrimaryKey: false, notNull: true },
            { id: columnId("shop", "products", "is_active"), name: "is_active", dataType: "boolean", isPrimaryKey: false, notNull: true },
        ],
    },
    {
        name: "orders",
        position: gridPosition(0, 1),
        columns: [
            { id: columnId("shop", "orders", "id"), name: "id", dataType: "serial", isPrimaryKey: true, notNull: true },
            { id: columnId("shop", "orders", "customer_id"), name: "customer_id", dataType: "integer", isPrimaryKey: false, notNull: true, foreignTo: { name: "customers", column: "id" } },
            { id: columnId("shop", "orders", "status"), name: "status", dataType: "varchar", isPrimaryKey: false, notNull: true },
            { id: columnId("shop", "orders", "placed_at"), name: "placed_at", dataType: "timestamp", isPrimaryKey: false, notNull: true },
        ],
    },
    {
        name: "order_items",
        position: gridPosition(1, 1),
        columns: [
            { id: columnId("shop", "order_items", "id"), name: "id", dataType: "serial", isPrimaryKey: true, notNull: true },
            { id: columnId("shop", "order_items", "order_id"), name: "order_id", dataType: "integer", isPrimaryKey: false, notNull: true, foreignTo: { name: "orders", column: "id" } },
            { id: columnId("shop", "order_items", "product_id"), name: "product_id", dataType: "integer", isPrimaryKey: false, notNull: true, foreignTo: { name: "products", column: "id" } },
            { id: columnId("shop", "order_items", "quantity"), name: "quantity", dataType: "integer", isPrimaryKey: false, notNull: true },
            { id: columnId("shop", "order_items", "unit_price"), name: "unit_price", dataType: "numeric", isPrimaryKey: false, notNull: true },
        ],
    },
];

const team: Table[] = [
    {
        name: "users",
        position: gridPosition(0, 0),
        columns: [
            { id: columnId("team", "users", "id"), name: "id", dataType: "serial", isPrimaryKey: true, notNull: true },
            { id: columnId("team", "users", "email"), name: "email", dataType: "varchar", isPrimaryKey: false, notNull: true, unique: true },
            { id: columnId("team", "users", "display_name"), name: "display_name", dataType: "varchar", isPrimaryKey: false, notNull: false },
        ],
    },
    {
        name: "organizations",
        position: gridPosition(1, 0),
        columns: [
            { id: columnId("team", "organizations", "id"), name: "id", dataType: "serial", isPrimaryKey: true, notNull: true },
            { id: columnId("team", "organizations", "name"), name: "name", dataType: "varchar", isPrimaryKey: false, notNull: true },
            { id: columnId("team", "organizations", "slug"), name: "slug", dataType: "varchar", isPrimaryKey: false, notNull: true, unique: true },
        ],
    },
    {
        name: "memberships",
        position: gridPosition(0, 1),
        columns: [
            { id: columnId("team", "memberships", "id"), name: "id", dataType: "serial", isPrimaryKey: true, notNull: true },
            { id: columnId("team", "memberships", "user_id"), name: "user_id", dataType: "integer", isPrimaryKey: false, notNull: true, foreignTo: { name: "users", column: "id" } },
            { id: columnId("team", "memberships", "organization_id"), name: "organization_id", dataType: "integer", isPrimaryKey: false, notNull: true, foreignTo: { name: "organizations", column: "id" } },
            { id: columnId("team", "memberships", "role"), name: "role", dataType: "varchar", isPrimaryKey: false, notNull: true },
        ],
    },
    {
        name: "invitations",
        position: gridPosition(1, 1),
        columns: [
            { id: columnId("team", "invitations", "id"), name: "id", dataType: "serial", isPrimaryKey: true, notNull: true },
            { id: columnId("team", "invitations", "organization_id"), name: "organization_id", dataType: "integer", isPrimaryKey: false, notNull: true, foreignTo: { name: "organizations", column: "id" } },
            { id: columnId("team", "invitations", "email"), name: "email", dataType: "varchar", isPrimaryKey: false, notNull: true },
            { id: columnId("team", "invitations", "accepted_at"), name: "accepted_at", dataType: "timestamp", isPrimaryKey: false, notNull: false },
        ],
    },
];

export const schemaTemplates: SchemaTemplate[] = [
    {
        id: "blog",
        name: "Blog",
        description: "Users, posts and comments — the smallest schema with two levels of relations.",
        tables: blog,
    },
    {
        id: "shop",
        name: "Shop",
        description: "Customers, products, orders and order items — a classic ordering model.",
        tables: shop,
    },
    {
        id: "team",
        name: "Team workspace",
        description: "Users, organizations, memberships and invitations — multi-tenant basics.",
        tables: team,
    },
];

export function findSchemaTemplate(id: string): SchemaTemplate | undefined {
    return schemaTemplates.find(template => template.id === id);
}

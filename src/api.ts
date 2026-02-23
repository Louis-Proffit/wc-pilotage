import apiFetch from "@wordpress/api-fetch";

const WC_V3_BASE_URL = "/wc/v3"
const DEFAULT_PET_PAGE = 100

export type Metadata = {
    id: number,
    key: string,
    value: string
}

export type Product = {
    id: number,
    name: string,
    quantity: number,
    image: {
        src: string
    },
    meta_data: Metadata[],
    weight:string
}

export type Variation = {
    id: number,
    meta_data: Metadata[],
    weight:string
}

export type Order = {
    id: number,
    date_created: string,
    total: string,
    billing: {
        first_name: string,
        last_name: string
        email: string,
        phone: string,
        address_1: string,
        address_2: string,
        postcode: string,
        city: string,
        country: string
    },
    shipping: {
        first_name: string,
        last_name: string,
        company: string,
        email: string,
        phone: string,
        address_1: string,
        address_2: string,
        postcode: string,
        city: string,
        country: string
    },
    line_items: OrderLine[],
    currency: string,
    shipping_total: number,
    status: string
    meta_data: Metadata[]
}

export type Note = {
    id: number,
    author: string
    customer_note: boolean
    date_created: string
    date_created_gmt: string
    note: string
}

export type OrderLine = {
    id: number,
    name: string,
    quantity: number,
    image: {
        src: string
    },
    product_id: number,
    variation_id: number,
    stock: number
}

export type ConcatenatedOrderLine = {
    product_id: number,
    variation_id: number,
    name: string,
    quantity: number,
    image_src: string,
    stock: number
}

export function getAllOrders(): Promise<Order[]> {
    return Promise.all([
        apiFetch({path: `${WC_V3_BASE_URL}/orders?per_page=${DEFAULT_PET_PAGE}&status=processing`}) as Promise<Order[]>,
        apiFetch({path: `${WC_V3_BASE_URL}/orders?per_page=${DEFAULT_PET_PAGE}&status=on-hold`}) as Promise<Order[]>,
        apiFetch({path: `${WC_V3_BASE_URL}/orders?per_page=${DEFAULT_PET_PAGE}&status=pending`}) as Promise<Order[]>,
        apiFetch({path: `${WC_V3_BASE_URL}/orders?per_page=${DEFAULT_PET_PAGE}&status=failed`}) as Promise<Order[]>
    ]).then(([processing, onhold, pending, failed]) =>[...processing, ...onhold, ...pending, ...failed])
}

export function getAllProducts(): Promise<Product[]> {
    return apiFetch({path: `${WC_V3_BASE_URL}/products/?per_page=${DEFAULT_PET_PAGE}`})
}

export function getProduct(product_id: number): Promise<Product> {
    return apiFetch({path: `${WC_V3_BASE_URL}/products/${product_id}`})
}

export function getVariation(product_id: number, variation_id: number): Promise<Variation> {
    return apiFetch({path: `${WC_V3_BASE_URL}/products/${product_id}/variations/${variation_id}`})
}

export function getAllNotesFromOrder(orderId: number): Promise<Note[]> {
    return apiFetch({path: `${WC_V3_BASE_URL}/orders/${orderId}/notes`})
}

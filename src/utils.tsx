import {ConcatenatedOrderLine, getProduct, getVariation, Metadata, Note, Order} from "./api";
import {
    Card,
    CardBody,
    CardHeader, Spinner
} from "@wordpress/components";
import {DefaultComponentProps, OverridableTypeMap} from "@mui/material/OverridableComponent";
import useSWR from "swr";

const PRINTING_TIME_KEY = "_printing_time"
const SYSTEM_NOTE_AUTHOR = "WooCommerce"

export function capitalizeName(value: string): string {
    return value.split(" ").map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase()).join(" ")
}

export function phonePrefix(value:string):string {
    if (value.startsWith("+")) {
        return value.substring(0, 3)
    } else {
        return ""
    }
}

export function formatPhone(value: string): string {
    if (value.startsWith("+")) {
        return value.substring(3)
    } else {
        return value
    }
}

export const getTotalPrice = (orders: Order[]) => {
    return orders.reduce((acc, val) => {
        const numberVal = Number.parseFloat(val.total)
        if (isNaN(numberVal)) {
            return acc;
        } else {
            return +acc + numberVal;
        }
    }, 0)
}

interface TotalPriceCardProps extends OverridableTypeMap {
    props: { totalPrice: number },
    defaultComponent: "div"
}

export function TotalPriceCard(props: DefaultComponentProps<TotalPriceCardProps>) {
    return <Card {...props}>
        <CardHeader>
            <h3>Chiffre d'affaires</h3>
        </CardHeader>
        <CardBody>
            <h3>
                {props.totalPrice} €
            </h3>
        </CardBody>
    </Card>
}

interface TotalPrintTimeCardProps extends OverridableTypeMap {
    props: { lines: ConcatenatedOrderLine[] },
    defaultComponent: "div"
}

export function TotalPrintTimeCard(props: DefaultComponentProps<TotalPrintTimeCardProps>) {
    const {data: print_time} = useSWR("/print-time", () => computeTotalPrintTime(props.lines))
    if (print_time === undefined) {
        return <Spinner/>
    } else {
        const {minutes, hours} = getHoursMinutes(print_time)
        return <Card {...props}>
            <CardHeader>
                <h3>Temps d'impression</h3>
            </CardHeader>
            <CardBody>
                <h3>
                    {hours} h {minutes} min
                </h3>
            </CardBody>
        </Card>

    }
}

export async function computeTotalWeight(order: Order): Promise<number> {
    const promises: Promise<number>[] = order.line_items.map(async (line) => {
        if (line.variation_id === 0) {
            const product = await getProduct(line.product_id);
            return parseFloat(product.weight)
        } else {
            const variation = await getVariation(line.product_id, line.variation_id);
            return parseFloat(variation.weight)
        }
    })
    const results = await Promise.all(promises);
    console.log("Computed weights : ", results)
    return results.reduce((acc, val) => {
        if (isNaN(val)) {
            return acc;
        } else {
            return +acc + val;
        }
    }, 0);
}

export function find_metadata(metadatas: Metadata[], key: string): Metadata | undefined {
    return metadatas.find((metadata) => metadata.key === key)
}

export function filterSystemNotes(notes: Note[]): Note[] {
    return notes.filter((note) => note.author !== SYSTEM_NOTE_AUTHOR)
}

export function shouldDisplayShipping(order: Order): boolean {
    return (order.billing.first_name !== order.shipping.first_name)
        || (order.billing.last_name !== order.shipping.last_name)
        || (order.billing.address_1 !== order.shipping.address_1)
        || (order.billing.address_2 !== order.shipping.address_2)
        || (order.billing.postcode !== order.shipping.postcode)
        || (order.billing.city !== order.shipping.city)
}

export async function computeTotalPrintTime(lines: ConcatenatedOrderLine[]): Promise<number> {
    const promises: Promise<{ quantity: number, printing_time: string | undefined }>[] = lines.map(async (line) => {
        if (line.variation_id === 0) {
            const product = await getProduct(line.product_id);
            console.debug("Product : ", product)
            return {quantity: line.quantity, printing_time: find_metadata(product.meta_data, PRINTING_TIME_KEY)?.value};
        } else {
            const variation = await getVariation(line.product_id, line.variation_id);
            console.debug("Variation : ", variation)
            return {
                quantity: line.quantity,
                printing_time: find_metadata(variation.meta_data, PRINTING_TIME_KEY)?.value
            };
        }
    })
    const results = await Promise.all(promises);
    console.log("Computed printing times : ", results)
    const printing_times = results.map(({printing_time, quantity}) => {
        if (printing_time !== undefined) {
            const parsed_print_time = Number.parseFloat(printing_time);
            if (!isNaN(parsed_print_time)) {
                return parsed_print_time * quantity;
            }
        }
        return 0;

    });
    return printing_times.reduce((acc, val) => +acc + val, 0);
}


export function getOrderLinesFromOrder(orders: Order[]): ConcatenatedOrderLine[] {
    const result: Map<string, ConcatenatedOrderLine> = new Map()
    orders.map((order) => {
        order.line_items.map((line) => {
            const key = `${line.product_id}:${line.variation_id}`
            const current = result.get(key)
            if (current === undefined) {
                result.set(key, {
                    product_id: line.product_id,
                    variation_id: line.variation_id,
                    quantity: line.quantity,
                    name: line.name,
                    image_src: line.image.src,
                    stock: 0 // TODO
                })
            } else {
                current.quantity += line.quantity
            }
        });
    })
    return Array.from(result.values())
}

export function getHoursMinutes(minutes: number) {
    const hours = Math.floor(minutes / 60)
    const remainingMinutes = minutes - 60 * hours
    return {hours, minutes: remainingMinutes}
}
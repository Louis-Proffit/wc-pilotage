import "./style.scss";

import {Action, DataViews, filterSortAndPaginate, SupportedLayouts, View, ViewTable} from '@wordpress/dataviews/wp';
import {useState, useMemo, useRef} from '@wordpress/element';
import {__} from '@wordpress/i18n';
import {
    __experimentalText as Text,
    __experimentalHeading as Heading,
    Card,
    CardBody,
    Button,
    Icon,
    Spinner
} from '@wordpress/components';
import {pin, edit} from '@wordpress/icons'

import {
    capitalizeName,
    computeTotalWeight,
    filterSystemNotes, formatPhone,
    getOrderLinesFromOrder,
    getTotalPrice, phonePrefix, shouldDisplayShipping,
    TotalPriceCard,
    TotalPrintTimeCard,
    find_metadata
} from "./utils";
import {
    ConcatenatedOrderLine,
    getAllNotesFromOrder,
    getAllOrders,
    Order,
    OrderLine,
} from "./api";
import {Field} from "@wordpress/dataviews";
import useSWR from "swr";
import {Chip, createTheme, ThemeProvider} from "@mui/material";
import {Column, Row} from "./Components";

const MIN_WEIGHT_ALERT = 93;
const MAX_WEIGHT_ALERT = 100;
const DEFAULT_LAYOUT: SupportedLayouts = {};

const ORDERS_FIELDS: Field<Order>[] = [{
    id: 'prenom',
    label: __('Prénom'),
    getValue: ({item}) => capitalizeName(item.billing.first_name),
    enableGlobalSearch: true,
}, {
    id: 'nom', label: __('Nom'), getValue: ({item}) => capitalizeName(item.billing.last_name), enableGlobalSearch: true
}, {
    id: 'date', label: __('Date'), render: ({item}) => {
        const date = new Date(Date.parse(item.date_created))
        return <Text className={item.status}>{date.getDate()}</Text>
    }, type: "datetime"
}, {
    id: 'notes',
    label: __('Notes'),
    enableGlobalSearch: true,
    render: ({item}) => <NotesChip orderId={item.id}/>
}, {
    id: 'price', label: __('Prix'), getValue: ({item}) => item.total, enableGlobalSearch: true,
},];

const ORDER_LINE_FIELDS: Field<OrderLine>[] = [{
    id: 'name', label: __('Name'), getValue: ({item}) => item.name, enableGlobalSearch: true,
}, {
    id: 'quantity', label: __('Quantité'), getValue: ({item}) => item.quantity,
    render: ({item}) => {
        if (item.quantity === 1) {
            return 1
        } else {
            return <Chip label={item.quantity} color="error"/>
        }
    },
    enableGlobalSearch: true,
}, {
    id: 'image',
    label: __('Image'),
    render: ({item}) => {
        return <img src={item.image.src} alt="TODO" width={50} height={50}/>
    },
    enableSorting: false,
}]

const ORDERS_LINE_FIELDS: Field<ConcatenatedOrderLine>[] = [{
    id: 'name', label: __('Name'), getValue: ({item}) => item.name, enableGlobalSearch: true,
}, {
    id: 'quantity', label: __('Quantité'), getValue: ({item}) => item.quantity, enableGlobalSearch: true,
}, {
    id: 'image',
    label: __('Image'),
    render: ({item}) => {
        return <img src={item.image_src} alt="TODO" width={50} height={50}/>
    },
    enableSorting: false,
},]

const DEFAULT_VIEW: ViewTable = {
    type: 'table',
    perPage: 100,
    page: 1,
    sort: {
        field: 'date',
        direction: 'desc',
    },
    search: '',
    filters: [],
}

export const NotesChip = ({orderId}: { orderId: number }) => {
    const {data: notes} = useSWR(`/orders/notes/${orderId}`, () => getAllNotesFromOrder(orderId))

    if (notes === undefined) {
        return <Spinner/>
    } else {
        const count = filterSystemNotes(notes).length
        if (count === 0) {
            return <Chip label="0"/>
        } else {
            return <Chip label={`${count}`} color="primary"/>
        }
    }
}

export const WeightChip = ({order}: { order: Order }) => {
    const {data: weight} = useSWR(`/orders/weight/${order.id}`, () => computeTotalWeight(order))

    if (weight === undefined) {
        return <Spinner/>
    } else {
        if (weight <= MAX_WEIGHT_ALERT && weight >= MIN_WEIGHT_ALERT) {
            return <Chip label={`${weight} g`} color="yellow"/>
        } else {
            return <>{weight} g</>
        }
    }
}

const OrdersComponent = function({orders, onSelectOrder, selected}: {
    orders: Order[] | undefined,
    onSelectOrder: (order: Order) => void,
    selected:number,
}) {
    if (orders === undefined) {
        return <Spinner/>
    } else {

        const [view, setView] = useState<View>({
            ...DEFAULT_VIEW,
            fields: ['date', 'prenom', 'nom', 'price', 'notes'],
        });

        const {data: processedOrders, paginationInfo} = useMemo(() => {
            return filterSortAndPaginate(orders, view, ORDERS_FIELDS);
        }, [orders, view]);

        const actions: Action<Order>[] = [
            {
                id: 'select',
                label: 'Sélectionner',
                isPrimary: true,
                icon: <Icon icon={pin}/>,
                callback: ([item]) => {
                    onSelectOrder(item)
                },
            },
            {
                id: 'edit',
                label: "Modifier",
                icon: <Icon icon={edit}/>,
                callback: ([item]) => {
                    window.open(`/wp-admin/admin.php?page=wc-orders&action=edit&id=${item.id}`)
                }
            }
        ]

        return (<DataViews<Order>
            data={processedOrders}
            fields={ORDERS_FIELDS}
            view={view}
            onChangeView={setView}
            defaultLayouts={DEFAULT_LAYOUT}
            actions={actions}
            paginationInfo={paginationInfo}
            getItemId={(item: Order) => `${item.id}`}/>);
    }
}

const OrderLinesComponent = ({order}: { order: Order }) => {
    const lines = order.line_items

    const [view, setView] = useState<View>({
        ...DEFAULT_VIEW,
        fields: ['image', 'name', 'quantity'],
    });

    const actions: Action<OrderLine>[] = [
        {
            id: "edit",
            label: "Modifier",
            icon: <Icon icon={edit}/>,
            isPrimary: true,
            callback: ([item]) => {
                console.log(item)
                window.open(`/wp-admin/post.php?post=${item.product_id}&action=edit`)
            }
        }
    ]


    const {data: processedLines, paginationInfo} = useMemo(() => {
        return filterSortAndPaginate(lines, view, ORDER_LINE_FIELDS);
    }, [lines, view]);

    return (<DataViews<OrderLine>
        data={processedLines}
        fields={ORDER_LINE_FIELDS}
        view={view}
        actions={actions}
        onChangeView={setView}
        defaultLayouts={DEFAULT_LAYOUT}
        paginationInfo={paginationInfo}
        getItemId={(item) => `${item.id}`}/>);
}

const OrdersLinesComponent = ({lines}: { lines: ConcatenatedOrderLine[] | undefined }) => {
    if (lines === undefined) {
        return <Spinner/>
    } else {
        const [view, setView] = useState<View>({
            ...DEFAULT_VIEW,
            fields: ['image', 'name', 'quantity'],
        });

        const actions: Action<ConcatenatedOrderLine>[] = [
            {
                id: "edit",
                label: "Modifier",
                icon: <Icon icon={edit}/>,
                isPrimary: true,
                callback: ([item]) => {
                    window.open(`/wp-admin/post.php?post=${item.product_id}&action=edit`)
                }
            }
        ]

        const {data: processedLines, paginationInfo} = useMemo(() => {
            return filterSortAndPaginate(lines, view, ORDERS_LINE_FIELDS);
        }, [lines, view]);

        return (<DataViews<ConcatenatedOrderLine>
            data={processedLines}
            fields={ORDERS_LINE_FIELDS}
            view={view}
            actions={actions}
            onChangeView={setView}
            defaultLayouts={DEFAULT_LAYOUT}
            paginationInfo={paginationInfo} getItemId={(line) => `${line.product_id}:${line.variation_id}`}/>);
    }
}


const SummaryComponent = ({orders, lines}: { orders: Order[], lines: ConcatenatedOrderLine[] }) => {
    const totalPrice = getTotalPrice(orders)
    return <Row>
        <TotalPriceCard className="m-5" totalPrice={totalPrice}/>
        <TotalPrintTimeCard className="m-5" lines={lines}/>
    </Row>
}

const CopyChip = ({label}: { label: string }) => {
    return <div className="m-1">
        <Chip label={label} onClick={() => {
            navigator.clipboard.writeText(label).then(() => console.log("Clicked"))
        }}/>
    </div>
}

const OrderModeComponent = ({order, clearOrder}: {
    order: Order,
    clearOrder: () => unknown
}) => {
    const {data: notes} = useSWR(`/orders/notes/${order.id}`, () => getAllNotesFromOrder(order.id))
    const filteredNotes = notes ? filterSystemNotes(notes) : notes
    const renderShipping = (order: Order) => {
        if (shouldDisplayShipping(order)) {
            return <Column>
                <Text weight="bold">Expédition : </Text>
                <Text>{order.shipping.company}</Text>
                <Text>{order.shipping.address_1} {order.shipping.address_2}</Text>
                <Text>{order.shipping.postcode} {order.shipping.city}</Text>
            </Column>
        } else {
            return null
        }
    }

    const renderWeight = (order: Order) => {
        const {data: weight} = useSWR(`/orders/weight/${order.id}`, () => computeTotalWeight(order))

        if (weight === undefined) {
            return <Spinner/>
        } else {
            if (weight <= MAX_WEIGHT_ALERT && weight >= MIN_WEIGHT_ALERT) {
                return <Column>
                    <Text weight="bold">Poids :</Text>
                    <Chip label={`${weight} g`} color="yellow" className="w-min"/>
                </Column>
            } else {
                return null
            }
        }
    }

    const date = new Date(Date.parse(order.date_created))
    
    const renderOrderNote = (order:Order) => {
        const metadata = find_metadata(order.meta_data, "note")
        if(metadata !== undefined) {
            return <Row>
                <Text weight="bold">Note de commande : </Text>
                <Text>{metadata.value}</Text>
            </Row>
        } else {
            return null
        }
    }

    return <Column>
        <Row>
            <div className="flex-1 mx-1">
                <Card>
                    <CardBody>
                        <Column>
                            <Text weight="bold">Date : {date.toLocaleDateString()}</Text>
                            <Text weight="bold">Facturation : </Text>
                            <Row>
                                <CopyChip label={capitalizeName(order.billing.first_name)}/>
                                <CopyChip label={capitalizeName(order.billing.last_name)}/>
                            </Row>
                            <CopyChip label={order.billing.email}/>
                            <Row className="align-items-center">
                                <Text>{phonePrefix(order.billing.phone)}</Text>
                                <CopyChip label={formatPhone(order.billing.phone)}/>
                            </Row>
                            <CopyChip label={`${order.billing.address_1} ${order.billing.address_2}`}/>
                            <CopyChip label={`${order.billing.postcode} ${order.billing.city}`}/>
                            <Text>{order.billing.country}</Text>
                            {renderShipping(order)}
                            <Row>
                                <div className="mr-5">
                                    <Column>
                                        <Text weight="bold">Total : </Text>
                                        <Text>{order.total} {order.currency} (dont {order.shipping_total} {order.currency} de
                                            frais
                                            de
                                            port)</Text>
                                    </Column>
                                </div>
                                {renderWeight(order)}
                            </Row>
                            {renderOrderNote(order)}
                        </Column>
                    </CardBody>
                </Card>
            </div>
            <div className="flex-1 mx-1">
                <Column>
                    <Button className="my-1" variant="primary" onClick={() => clearOrder()}>Désélectionner</Button>
                    <Card className="my-1">
                        <CardBody>
                            {filteredNotes !== undefined ? <ul>{
                                filteredNotes.map((note) => <li key={note.id}>{note.author} : {note.note}</li>)
                            }</ul> : <Spinner/>}
                        </CardBody>
                    </Card>
                </Column>
            </div>
        </Row>
        <Heading>Produits de la commande {order.id}</Heading>
        <OrderLinesComponent order={order}/>
    </Column>
}

const OrdersModeComponent = ({orders}: { orders: Order[] | undefined }) => {
    if (orders === undefined) {
        return <Spinner/>
    } else {
        const lines = getOrderLinesFromOrder(orders)
        return <Column>
            <Heading>Résumé</Heading>
            <SummaryComponent orders={orders} lines={lines}/>
            <Heading>Produits</Heading>
            <OrdersLinesComponent lines={lines}/>
        </Column>
    }
}

const App = () => {
    const {data: orders} = useSWR("/orders", getAllOrders)
    // const [orders, setOrders] = useState<Order[] | null>(null)
    const [selectedOrder, selectOrder] = useState<Order | null>(null)

    console.log(orders)

    const theme = createTheme({
        palette: {
            yellow: {
                main: '#E3D026',
                light: '#E9DB5D',
                dark: '#A29415',
                contrastText: '#242105',
            },
        }
    })

    const rootRef= useRef(null)

    return <ThemeProvider theme={theme}>
        <Row>
            <div className="flex-1 m-5">
                <Column>
                    <Heading>Commandes</Heading>
                    <OrdersComponent orders={orders} onSelectOrder={(order) => {
                        console.log("Selected order : ", order)
                        selectOrder(order);
                    }} innerRef={rootRef}/>
                </Column>
            </div>
            <div className="flex-1 m-5">
                <Column>
                    {
                        selectedOrder
                            ? <OrderModeComponent order={selectedOrder} clearOrder={() => selectOrder(null)}/>
                            : <OrdersModeComponent orders={orders}/>
                    }
                </Column>
            </div>
        </Row>
    </ThemeProvider>
}

export default App;
import {Component, ReactNode, ComponentProps} from "react";

type RowProps = { children: ReactNode } & ComponentProps<'div'>
type ColumnProps = { children: ReactNode } & ComponentProps<'div'>

export function Row(props: RowProps) {
    return <div {...props} className="row">
        {props.children}
    </div>
}

export function Column(props: ColumnProps) {
    return <div {...props} className="col">
        {props.children}
    </div>
}
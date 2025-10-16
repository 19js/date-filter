import { ColumnProps } from '@douyinfe/semi-ui/lib/es/table/interface';
import { ColumnRecord } from './DateSelectView'
import { RadialBar, Column, ColumnConfig } from '@ant-design/plots'
import './style.scss'
import { useState, useEffect } from 'react';
import { Select } from '@douyinfe/semi-ui'
import { DateSelectConfigInfo } from '../Config/config';

export interface ChartViewProps {
    data: ColumnRecord[];
    column: ColumnProps<ColumnRecord>[];
    width?: number;
    selectInfo: DateSelectConfigInfo;
}
function valueFormat(value: number, decimalDigits: number, numberScale: number):number {
    return decimalDigits > 0 ?  parseFloat((value / numberScale).toFixed(decimalDigits)) : parseInt((value / numberScale).toFixed(decimalDigits));
}
export function ValueUnit(numberScale: number) {
    const unit = {1: '', 1000: 'K', 10000: '万'}
    return unit[numberScale as keyof typeof unit] || '';
}
function OneDataChartView(props: ChartViewProps) {
    const decimalDigits = props.selectInfo.decimalDigits || 2;
    const numberScale = props.selectInfo.numberScale || 1;
    if (props.data.length === 1) {
        const titleKey = Object.keys(props.data[0]).find(item => item.indexOf('group')>-1)
        let title = '';
        if (titleKey) {
            title = props.data[0][titleKey];
        }
        const data = [] as  { x: string, y: number, type: string, diff: number }[];
        const columnData = [] as {type: string, value: number}[];
        props.column.forEach((item) => {
            if (item.dataIndex && item.dataIndex.indexOf('sum')>-1) {
                if(item.children && item.children.length > 0) {
                    const diffKey = item.children.find(item => item.dataIndex && item.dataIndex.indexOf('Diff')>-1);
                    item.children.forEach((child) => {
                        if (child.dataIndex && child.dataIndex.indexOf('Diff') === -1) {
                            data.push({
                                type:  child.title as string,
                                x: item.title as string,
                                y: valueFormat(props.data[0][child.dataIndex as string], decimalDigits, numberScale),
                                diff: valueFormat(props.data[0][diffKey?.dataIndex as string], decimalDigits, numberScale),
                            })
                        }
                    })
                } else {
                    columnData.push({
                        type: item.title as string,
                        value: valueFormat(props.data[0][item.dataIndex as string], decimalDigits, numberScale),
                    })
                }
            }
        })
        if (data.length > 0) {
           return <div className='chart-view-item'>
            <RadialBar title={{
            title: title,
            align: 'center'
           }}
           tooltip={
            {
                items: [
                    (datum, index, data, column) => ( {
                        name: datum.type+datum.x,
                        value: datum.y + ValueUnit(numberScale) + (datum.type === '当前' ? ' 差额:' + datum.diff + ValueUnit(numberScale) : ''),
                    } ),
                ]
            }
           }
           radius={1} innerRadius={0.2} width={500} height={400} data={data.sort((a,b) => a.y - b.y)} xField="x" yField="y" colorField="type" group={true} />
           </div>
        }
        if (columnData.length > 0) {
            return (
                <div className='chart-view-item'>
                    <Column width={500} height={400} data={columnData} xField="type" yField="value" title={{
                        title: title,
                        align: 'center'
                    }} tooltip={
                        {
                            items: [
                                (datum, index, data, column) => ( {
                                    name: datum.type,
                                    value: datum.value,
                                } ),
                            ]
                        }
                    } />
                </div>
           )
        }
        return <></>
    } else {
        return null
    }
}
export interface DataInterface {
    cate: string;
    current: number;
    last: number;
    diff: number;
    achieve_type: string
}
export interface Data1Interface {
    cate: string;
    current: number;
    achieve_type: string;
    last?:number;
    diff?: number;
}
function MoreDataChartView(props: ChartViewProps) {
    const decimalDigits = props.selectInfo.decimalDigits || 2;
    const numberScale = props.selectInfo.numberScale || 1;
    let res: null | JSX.Element = null;
    let res1: null | JSX.Element = null;
    if (props.data.length > 1) {
        let title = '';
        const data = [] as  DataInterface[];
        const data1 = [] as Data1Interface[];
        props.column.forEach((item) => {
            if (item.dataIndex && item.dataIndex.indexOf('group')>-1) {
                title = item.title as string;
            }
            if (item.dataIndex && item.dataIndex.indexOf('sum')>-1) {
                if(item.children && item.children.length > 0) {
                    const diffColumn = item.children.find(item => item.dataIndex && item.dataIndex.indexOf('Diff')>-1);
                    const lastColumn = item.children.find(item => item.dataIndex && item.dataIndex.indexOf('YoY')>-1);
                    const currentColumn = item.children.find(item => item.dataIndex && item.dataIndex.indexOf('YoY')===-1 && item.dataIndex.indexOf('Diff')===-1);
                    props.data.forEach((record) => {
                        data.push({
                            cate: record[item.groupKey as string],
                            current: valueFormat(record[currentColumn?.dataIndex as string],decimalDigits, numberScale),
                            last: valueFormat(record[lastColumn?.dataIndex as string],decimalDigits, numberScale),
                            diff: valueFormat(record[diffColumn?.dataIndex as string],decimalDigits, numberScale),
                            achieve_type: item.title as string,
                        })
                        data1.push({
                            cate: record[item.groupKey as string],
                            current: valueFormat(record[currentColumn?.dataIndex as string],decimalDigits, numberScale),
                            last: valueFormat(record[lastColumn?.dataIndex as string],decimalDigits, numberScale),
                            diff: valueFormat(record[diffColumn?.dataIndex as string],decimalDigits, numberScale),
                            achieve_type: item.title as string,
                        })
                    })
                } else {
                    props.data.forEach((record) => {
                        data1.push({
                            cate: record[item.groupKey],
                            current: valueFormat(record[item?.dataIndex as string],decimalDigits, numberScale),
                            achieve_type: item.title as string,
                        })
                    })
                }
            }
        })
        if (data.length > 0) {
            const config:ColumnConfig = {
                data,
                xField: 'cate',
                yField: ['current', 'last'],
                seriesField: 'achieve_type',
                colorField: (d: DataInterface) => d.diff > 0 ? '增长' : '下降',
                columnStyle: {
                    radius: [20, 20, 0, 0],
                },
                columnWidthRatio: 0.5,
                title: {
                    title: title + '增量情况',
                    align: 'center'
                },
                axis: {
                    y: { labelFormatter: '~s'}
                },
                tooltip: {
                    shared: false,
                    items: [(d) => {
                        return {
                            name: d.achieve_type,
                            value: d.current + ValueUnit(numberScale) + (d.diff > 0 ? ' 增长:' + d.diff + ValueUnit(numberScale)  : ' 差额:' + d.diff + ValueUnit(numberScale)) + ' 同比:' +  d.last + ValueUnit(numberScale),
                        }
                    }]
                },
                scale: {
                    color: {
                        relations: [['下降', '#d62728'], ['增长', '#339d5f']]
                    }
                },
                labels: [
                    { text: 'achieve_type', position: 'top', transform: [{ type: 'exceedAdjust' }], dy: -30 },
                ]
            }
            if (props.width) {
                config.width = data.length > 8 ? props.width - 40 : props.width < 800 ? props.width - 40 : parseInt((props.width / 2 - 40).toFixed(0));
            }
            if (data.length > 8) {
                config.slider = {
                    x: data.length > 8
                }
            }
            res = (
                <div className='chart-view-item'>
                    <Column {...config } />
                </div>
            )
        }
        if (data1.length > 0) {
            const config:ColumnConfig = {
                data: {
                    value: data1,
                    transform: [
                        {type: 'sortBy', fields: [['current', false]]}
                    ]
                },
                xField: 'cate',
                yField: 'current',
                seriesField: 'achieve_type',
                colorField: 'achieve_type',
                columnStyle: {
                    radius: [20, 20, 0, 0],
                },
                columnWidthRatio: 0.5,
                title: {
                    title: title + '排名',
                    align: 'center'
                },
                axis: {
                    y: { labelFormatter: '~s'}
                },
                tooltip: {
                    shared: false,
                    items: [(d) => {
                        return {
                            name: d.achieve_type,
                            value: d.current + ValueUnit(numberScale),
                        }
                    }]
                },
                labels: [
                    { text: 'achieve_type', position: 'top', transform: [{ type: 'exceedAdjust' }], dy: -30 },
                ]
            }
            if (props.width) {
                config.width = data1.length > 8 ? props.width - 40 :  props.width < 800 ? props.width-40 : parseInt(((props.width / 2) - 40).toFixed(0));
            }
            if (data1.length > 8) {
                config.slider = {
                    x: data1.length > 8
                }
            }
            res1 = (
                <div className='chart-view-item'>
                    <Column {...config } />
                </div>
            )
        }
    }
    return (<>{res1} {res}</>);
}
export default function ChartView(props: ChartViewProps) {
    const [width, setWidth] = useState(0);
    useEffect(() => {
        setWidth(document.body.clientWidth)
    }, [])
    return (
        <div className="chart-view">
            <div style={{ width: '100%'}}>
                <OneDataChartView { ...props } width={width} />
            </div>
            <MoreDataChartView { ...props } width={width} />
        </div>
    )
}
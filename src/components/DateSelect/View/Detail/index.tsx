import { useEffect, useMemo, useState } from 'react'
import { DetailProp } from '../DateSelectView';
import { Table, Tooltip, Typography } from '@douyinfe/semi-ui';
import { base, dashboard, IFieldMeta, ITable, ITableMeta, IOpenCellValue } from "@lark-base-open/js-sdk";
import { ColumnProps } from '@douyinfe/semi-ui/lib/es/table/interface';
interface DetailShowProps {
    data: DetailProp[];
}
interface ColumnRecord {
    align?: 'left' | 'right' | 'center';
    [key: string]: any;
}
export default function DetailShow(props: DetailShowProps) {
    const [loading, setLoading] = useState(false);
    const [ sourceItem, setSourceItem ] = useState<string[]>();
    const [ metaList, setMetaList ] = useState<{[key:string]:IFieldMeta[]}>();
    const [ tableColumn, setTableColumn ] = useState<{[key:string]:ColumnProps<ColumnRecord>[]}>();
    const [ tableData, setTableData ] = useState<{[key:string]:ColumnRecord[]}>();
    function ObjectRender(data:any) {
        if (data === null) return ''
        const keys = Object.keys(data);
        if (keys.indexOf('text') > -1) {
            return data.text
        } else if (keys.indexOf('name') > -1) {
            return data.name;
        } else {
            return JSON.stringify(data);
        }
    }
    function renderHandle(text: any, item?: IFieldMeta) {
        switch (item?.type) {
            case 1002:
            case 1001:
            case 5:
                if (text === null) {
                    return '';
                }
                const date = new Date(text);
                return date.toLocaleDateString();
            default:
                break;
        }
        if (typeof text === 'object') {
            if(Array.isArray(text)) {
                let s = '';
                const l = text.length;
                text.forEach((item, index) => {
                    if (typeof item === 'object') {
                        s += ObjectRender(item);
                    } else {
                        s += item;
                    }
                    if (index < l - 1) {
                        s += '|';
                    }
                })
                return s.trimEnd();
            }else {
                return ObjectRender(text);
            }
        } else {
            return text;
        }
    }
    function getMetaList(tableIds: string[]) {
        return new Promise((resolve) => {
            const l = tableIds.length;
            const metaList: {[key:string]:IFieldMeta[]} = {};
            const tableColumn:{[key:string]: ColumnProps<ColumnRecord>[]} = {};
            tableIds && tableIds.forEach(async (tableId, i) => {
                base.getTableById(tableId).then(async(table: ITable) => {
                    table.getFieldMetaList().then((FieldMetaList: IFieldMeta[]) => {
                        metaList[tableId] = FieldMetaList;
                        if(typeof tableColumn[tableId] === 'undefined') {
                            tableColumn[tableId] = [];
                        }
                        FieldMetaList.forEach((item) => {
                            tableColumn[tableId].push({
                                title: item.name,
                                dataIndex: item.id,
                                key: item.id,
                                align: 'center',
                                width: 100,
                                columnType: item,
                                ellipsis: { showTitle: false },
                                resize: true,
                                render: (text) => <Typography.Text ellipsis={{ showTooltip: true }}>{renderHandle(text,item)}</Typography.Text>,
                            })
                        })
                        if (i === l - 1) {
                            resolve(metaList);
                            setMetaList(metaList);
                            setTableColumn(tableColumn);
                        }
                    })
                })
            });
        });
    }
    useEffect(() => {
        if (props.data && props.data.length > 0) {
            setLoading(true);
            const dd:{[key:string]: {[fieldId: string]: IOpenCellValue}[]} = {};
            props.data.forEach(item => {
                if (typeof dd[item.sourceItem] === 'undefined') {
                    dd[item.sourceItem] = [];
                }
                dd[item.sourceItem].push(item.item.fields);
            });
            setSourceItem(Object.keys(dd));
            getMetaList(Object.keys(dd)).then(() => {
                setLoading(false);
            });
            setTableData(dd);
        }
    }, []);
    const scroll = useMemo(() => ({ y: 420, x: 800 }), []);
    return (
        <div className="main">
            {
               !loading && sourceItem && sourceItem?.length> 0 && sourceItem.map((item, index) => {
                    return (
                        <Table
                            loading={loading}
                            className="table"
                            bordered={true}
                            columns={tableColumn ? tableColumn[item] : []}
                            pagination={false}
                            style={{ marginBottom: 50 }}
                            dataSource={ tableData && tableData[item] ? tableData[item] : []}
                            scroll={scroll}
                            resizable={true}
                            key={index}
                        />
                    )
                })
            }
        </div>
    )
}
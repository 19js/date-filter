import './style.scss';
import { Children, useEffect, useState } from 'react';
import { DateSelectConfigInfo, checkAllDataAble } from '../Config/config';
import { Spin, Table, Modal, Tabs, TabPane, Space, Toast} from '@douyinfe/semi-ui';
import { ColumnProps } from '@douyinfe/semi-ui/lib/es/table/interface';
import { dashboard, DashboardState, base, ISingleSelectFieldMeta, IMultiSelectFieldMeta, IDataCondition, IDataRange, ITable, IRecord, IOpenCellValue, IFormulaFieldProperty, FilterConjunction, FilterOperator, IGetRecordsByPageParams, FieldType, IOpenMultiSelect, IOpenSingleSelect, IFilterInfo, ISelectFieldOption, IFormulaFieldMeta, IFieldProperty, ICommonSelectFieldProperty, bitable } from "@lark-base-open/js-sdk";
import DetailView from "./Detail/index";
import ChartView, { ValueUnit } from "./ChartVIew";
export interface DateSelectViewProps {
    filterDate: Date[];
    selectInfo: DateSelectConfigInfo;
}
interface DateSelectViewState {
  [key:string]: IRecord[];
}
export interface ColumnRecord {
    align?: 'left' | 'right' | 'center';
    dataIndex?: string;
    [key: string]: any;
    index?: number;
    groupKey?: string;
}
async function getTableAllData(table: ITable, temp:IRecord[], dateColumn: string,filterDate: Date[],pageTokenStr: number = 0, dataFilter:IFilterInfo = { conditions: [], conjunction: FilterConjunction.And}) {

    try{
        const requestDataCondition: IGetRecordsByPageParams = {
            pageSize: 200,
            filter: {
                conditions: [
                    {
                        fieldId: dateColumn,
                        operator: FilterOperator.IsGreater,
                        value: filterDate[0].getTime() -1,
                        fieldType: FieldType.DateTime
                    },
                    {
                        fieldId: dateColumn,
                        operator: FilterOperator.IsLess,
                        value: filterDate[1].getTime() + 1000,
                        fieldType: FieldType.DateTime
                    }
                ],
                conjunction: FilterConjunction.And
            }
        }
        if (dataFilter.conditions && dataFilter.conditions.length > 0) {
            dataFilter.conditions.forEach((conditions) => {
                requestDataCondition.filter?.conditions.push(conditions)
            })
        }
        if (pageTokenStr > 0) {
           requestDataCondition.pageToken = pageTokenStr;
        }
        const res = await table.getRecordsByPage(requestDataCondition)
        const { records, pageToken, hasMore } = res;
        temp = temp.concat(records)
        if (hasMore) {
            temp = await getTableAllData(table, temp,dateColumn,filterDate,pageToken,dataFilter)
        }
    }catch(e) {
        console.log(e);
    }
    return temp;   
}
export interface DetailProp {
    item: IRecord;
    sourceItem: string;
}

export default function DateSelectView(props: DateSelectViewProps) {
    const { filterDate, selectInfo } = props;
    const isCreate = DashboardState.Create === dashboard.state;
    const isConfig = DashboardState.Config === dashboard.state;
    const isView = DashboardState.View === dashboard.state;
    const [ tableData, setTableData ] = useState<DateSelectViewState>({});
    const [ loading, setLoading ] = useState(true);
    const [ tableColumns, setTableColumns ] = useState<ColumnProps<ColumnRecord>[][]>()
    const [ filterTableData, setTableFilterData ] = useState<ColumnRecord[][]>([])
    const [ sideSheetShow, setSideSheetShow ] = useState(false);
    const [ detailData, setDetailData ] = useState<DetailProp[]>([])
    const [activeKey, setActiveKey] = useState('2')
    function getColumnName(key: string, sourceItem: string) {
       const dd = selectInfo.usedColumn[sourceItem].find((v) => v.id === key)
       return dd ? dd.name : ''
    }
    function getColumnData(key: string, sourceItem: string) {
        const dd = selectInfo.usedColumn[sourceItem].find((v) => v.id === key)
        return dd ? dd : {}
    }
    function showDetailHandle(data: DetailProp[]) {
        setDetailData(data);
        setSideSheetShow(true);
    }
   
    function filterData(data:DateSelectViewState, columns: ColumnProps<ColumnRecord>[][]) {
        const filteredData = filterDateData(data);
        const tableData:ColumnRecord[][] = [];
        columns.forEach((column, index) => {
           const tt:ColumnRecord[] = [];
           const groupKey = 'group' + index;
           filteredData[groupKey] && Object.keys(filteredData[groupKey]).length>0 && Object.keys(filteredData[groupKey]).forEach((groupName) => {
               const ttt:ColumnRecord = {};
                column.forEach((item) => {
                    if(item.dataIndex && item.dataIndex.startsWith('sum') && groupName !== '未分组') { 
                        if(item.children && item.children.length > 0) {
                            item.children.forEach((clo) =>{
                                ttt[clo.cate + clo.si]=filteredData[groupKey][groupName][clo.cate + clo.si].value;
                                ttt[clo.cate + clo.si + '_data']=filteredData[groupKey][groupName][clo.cate + clo.si].data;
                                ttt[clo.cate + 'YoY' + clo.si]=filteredData[groupKey][groupName][clo.cate  + clo.si].YoYValue;
                                ttt[clo.cate + 'YoY' + clo.si + '_data']=filteredData[groupKey][groupName][clo.cate + clo.si].YoYData;
                                ttt[clo.cate  + 'Diff' + clo.si]= filteredData[groupKey][groupName][clo.cate + clo.si].value - filteredData[groupKey][groupName][clo.cate + clo.si].YoYValue;
                            })
                            ttt[groupKey]= groupName
                        } else {
                            ttt[item.dataIndex] = filteredData[groupKey][groupName][item.dataIndex].value;
                            ttt[item.dataIndex + '_data']=filteredData[groupKey][groupName][item.dataIndex].data;
                            ttt[groupKey] = groupName;
                        }
                        
                    }
                })
                let need = false;
                if(ttt[groupKey].indexOf('离职')>-1) { 
                    Object.keys(ttt).forEach((item) => {
                        if (item.indexOf('YoY') === - 1) {
                            if (ttt[item] > 0) {
                                need = true;
                            }
                        }
                    })
                } else {
                    need = true;
                }
                if (need) {
                    tt.push(ttt)
                }
           })
           tableData.push(tt);
        });
        setTableFilterData(tableData);
    }
    interface tableDataGroupRow {
        data: {item: IRecord; sourceItem: string}[],
        value: number;
        YoYData: {item: IRecord; sourceItem: string}[];
        YoYValue: number;
    }
    function getYoYDate(date:Date[]) {
        return date.map((value) => {
            const year = value.getFullYear();
           return new Date(year - 1, value.getMonth(), value.getDate(), value.getHours(), value.getMinutes() ,value.getSeconds());
        })
    }
    function filterDateData(data: DateSelectViewState):{[groupIndex: string]:{[rowIndex:string]:{[sumIndex:string]: tableDataGroupRow}}} {
        const temp: ColumnRecord[] = [];
        const groupData: {[groupIndex: string]:{[rowIndex:string]:{[sumIndex:string]: tableDataGroupRow}}}={};
        const YoYDate = getYoYDate(filterDate);
        selectInfo.dataSource.forEach((sourceItem) => {
            data[sourceItem].forEach((dataItem) => {
                if (dataItem.fields[selectInfo.dateColumn[sourceItem]] as unknown as number >= filterDate[0].getTime()
                    && dataItem.fields[selectInfo.dateColumn[sourceItem]] as unknown as number <= filterDate[1].getTime()) {
                        dataItem.fields['id'] = dataItem.recordId;
                        dataItem.fields['sourceItem'] = sourceItem;
                        temp.push(dataItem.fields as ColumnRecord)
                        if (selectInfo.groupColumn[sourceItem]) {
                            selectInfo.groupColumn[sourceItem].forEach((groupItem, gIndex) => {
                                selectInfo.sumColumn[sourceItem].forEach((sumItem, sIndex) => {
                                    if(typeof groupData['group'+gIndex] === 'undefined'){
                                        groupData['group'+gIndex]={}
                                    }
                                    const groupName = nameText(dataItem.fields[groupItem]);
                                    if (typeof groupData['group'+gIndex][groupName] === 'undefined'){
                                        groupData['group'+gIndex][groupName]={}
                                    }
                                    if (typeof groupData['group'+gIndex][groupName]['sum'+sIndex] === 'undefined'){
                                        groupData['group'+gIndex][groupName]['sum'+sIndex]={
                                            value: 0,
                                            data: [],
                                            YoYValue: 0,
                                            YoYData: []
                                        }
                                    }
                                    const dField = typeof dataItem.fields[sumItem] === 'number' ? dataItem.fields[sumItem] : 1;
                                    groupData['group'+gIndex][groupName]['sum'+sIndex]['value'] += dField;
                                    groupData['group'+gIndex][groupName]['sum'+sIndex]['data'].push({ item: dataItem, sourceItem: sourceItem })
                                    if(selectInfo.isUseSumCate && selectInfo.sumCateColumn && selectInfo.sumCateColumn[sourceItem]) {
                                        selectInfo.sumCateColumn[sourceItem].forEach((sumCateItem, sCI) => { 
                                            const columnData = getColumnData(sumCateItem, sourceItem) as IMultiSelectFieldMeta | ISingleSelectFieldMeta | IFormulaFieldMeta;
                                            let options = [] as ISelectFieldOption[];
                                            let f = false;
                                            if (typeof (columnData as IMultiSelectFieldMeta | ISingleSelectFieldMeta ).property.options !== 'undefined') {
                                                options = (columnData as IMultiSelectFieldMeta | ISingleSelectFieldMeta ).property.options;
                                            } else {
                                                f = true;
                                                options = ((((columnData as IFormulaFieldMeta).property as IFormulaFieldProperty).dataType?.property as IFieldProperty) as ICommonSelectFieldProperty).options;
                                            }

                                            options.forEach((option, oI) => {
                                                const kkk = 'sumCate'+ sIndex + '-' +sCI+'-' + oI;
                                                if (typeof groupData['group'+gIndex][groupName][kkk] === 'undefined') {
                                                    groupData['group'+gIndex][groupName][kkk] = {
                                                        value: 0,
                                                        data: [],
                                                        YoYValue: 0,
                                                        YoYData: []
                                                    }
                                                }
                                                const ddd:IOpenMultiSelect | IOpenSingleSelect = dataItem.fields[sumCateItem] as IOpenMultiSelect | IOpenSingleSelect;
                                                if (Array.isArray(ddd)) {
                                                    ddd.forEach((dddd) => {
                                                        if(dddd.text && dddd.text === option.name || dddd as unknown as string === option.id) {
                                                            groupData['group'+gIndex][groupName][kkk]['value'] += dField;
                                                            groupData['group'+gIndex][groupName][kkk]['data'].push({ item: dataItem, sourceItem: sourceItem })
                                                        }
                                                    })
                                                 }else{
                                                    if(ddd && ddd.text && ddd.text === option.name) {
                                                        groupData['group'+gIndex][groupName][kkk]['value'] += dField;
                                                        groupData['group'+gIndex][groupName][kkk]['data'].push({ item: dataItem, sourceItem: sourceItem })
                                                    }
                                                 }
                                            })
                                        })
                                    }
                                })
                            })
                        }
                }
                //同比数据
                if(selectInfo.isShowYoY) {
                    if (dataItem.fields[selectInfo.dateColumn[sourceItem]] as unknown as number >= YoYDate[0].getTime()
                        && dataItem.fields[selectInfo.dateColumn[sourceItem]] as unknown as number <= YoYDate[1].getTime()) {
                            dataItem.fields['id'] = dataItem.recordId;
                            dataItem.fields['sourceItem'] = sourceItem;
                            temp.push(dataItem.fields as ColumnRecord)
                            if (selectInfo.groupColumn[sourceItem]) {
                                selectInfo.groupColumn[sourceItem].forEach((groupItem, gIndex) => {
                                    selectInfo.sumColumn[sourceItem].forEach((sumItem, sIndex) => {
                                        if(typeof groupData['group'+gIndex] === 'undefined'){
                                            groupData['group'+gIndex]={}
                                        }
                                        const groupName = nameText(dataItem.fields[groupItem]);
                                        if (typeof groupData['group'+gIndex][groupName] === 'undefined'){
                                            groupData['group'+gIndex][groupName]={}
                                        }
                                        if (typeof groupData['group'+gIndex][groupName]['sum'+sIndex] === 'undefined'){
                                            groupData['group'+gIndex][groupName]['sum'+sIndex]={
                                                YoYValue: 0,
                                                YoYData: [],
                                                value: 0,
                                                data: []
                                            }
                                        }
                                        const dField = typeof dataItem.fields[sumItem] === 'number' ? dataItem.fields[sumItem] : 1;
                                        groupData['group'+gIndex][groupName]['sum'+sIndex]['YoYValue'] += dField;
                                        groupData['group'+gIndex][groupName]['sum'+sIndex]['YoYData'].push({ item: dataItem, sourceItem: sourceItem })
                                        if(selectInfo.isUseSumCate && selectInfo.sumCateColumn && selectInfo.sumCateColumn[sourceItem]) {
                                            selectInfo.sumCateColumn[sourceItem].forEach((sumCateItem, sCI) => { 
                                                const columnData = getColumnData(sumCateItem, sourceItem) as IMultiSelectFieldMeta | ISingleSelectFieldMeta | IFormulaFieldMeta;
                                                let options = [] as ISelectFieldOption[];
                                                if (typeof (columnData as IMultiSelectFieldMeta | ISingleSelectFieldMeta ).property.options !== 'undefined') {
                                                    options = (columnData as IMultiSelectFieldMeta | ISingleSelectFieldMeta ).property.options;
                                                } else {
                                        
                                                    options = ((((columnData as IFormulaFieldMeta).property as IFormulaFieldProperty).dataType?.property as IFieldProperty) as ICommonSelectFieldProperty).options;
                                                }
                                                options.forEach((option, oI) => {
                                                    const kkk = 'sumCate'+ sIndex + '-' +sCI+'-' + oI;
                                                    if (typeof groupData['group'+gIndex][groupName][kkk] === 'undefined') {
                                                        groupData['group'+gIndex][groupName][kkk] = {
                                                            value: 0,
                                                            data: [],
                                                            YoYValue: 0,
                                                            YoYData: []
                                                        }
                                                    }
                                                    const ddd:IOpenMultiSelect | IOpenSingleSelect = dataItem.fields[sumCateItem] as IOpenMultiSelect | IOpenSingleSelect;
                                                    if (Array.isArray(ddd)) {
                                                        ddd.forEach((dddd) => {
                                                            if(dddd.text === option.name) {
                                                                groupData['group'+gIndex][groupName][kkk]['YoYValue'] += dField;
                                                                groupData['group'+gIndex][groupName][kkk]['YoYData'].push({ item: dataItem, sourceItem: sourceItem })
                                                            }
                                                        })
                                                     }else{
                                                        if(ddd.text === option.name) {
                                                            groupData['group'+gIndex][groupName][kkk]['YoYValue'] += dField;
                                                            groupData['group'+gIndex][groupName][kkk]['YoYData'].push({ item: dataItem, sourceItem: sourceItem })
                                                        }
                                                     }
                                                })
                                            })
                                        }
                                    })
                                })
                            }
                    }
                }
                
            })
        })
        return groupData;
    }
    function nameText (data:IOpenCellValue) {
       let r = '未分组'
      if (data) {
        if (typeof data === 'object') {
            if(Array.isArray(data)) {
                if (data.length > 0) {
                    r = typeof (data[0] as { name: string}) .name !== 'undefined' ? (data[0] as {name: string}).name :  typeof (data[0] as { text: string}).text !== 'undefined' ? (data[0] as {text: string}).text : ''
                }
            } else {
               r = typeof (data as {name: string}).name !== 'undefined' ? (data as {name: string}).name :  typeof (data as {text: string}).text !== 'undefined' ? (data as {text:string}).text : ''
            }
        } else {
            r = data.toString();
        }
      }
      return r
    }

    function getList(): Promise<DateSelectViewState> {
        return new Promise((resolve, reject) => { 
            let dd:DateSelectViewState = {};
            let i = 0;
            const count = selectInfo.dataSource.length;     
            selectInfo.dataSource.forEach(async (item) => {
                const table = await base.getTable(item);
                let t: IRecord[] = []
                t = await getTableAllData(table, t, selectInfo.dateColumn[item], filterDate,0, selectInfo.dataFilter[item])
                if (selectInfo.isShowYoY) {
                    const lastYearDate = getYoYDate(filterDate)
                    let lt: IRecord[] = [];
                    lt = await getTableAllData(table, lt, selectInfo.dateColumn[item], lastYearDate, 0, selectInfo.dataFilter[item]);
                    t = t.concat(lt);
                }
                dd[item]=t;
                i++;
                console.log(i, count, dd, '==')
                if (i === count) {
                    console.log('获取数据完成')
                    resolve(dd);
                }
            });
        })
        
    }
    function textRender(text: null | number) {
      return  text ? selectInfo.numberScale ? (text / selectInfo.numberScale).toFixed(selectInfo.decimalDigits) + ValueUnit(selectInfo.numberScale) :selectInfo.numberScale ? (text / selectInfo.numberScale).toFixed(selectInfo.decimalDigits)  :text.toFixed(selectInfo.decimalDigits)   : 0
    }
    const HeaderStyle = () => (
        {
            style: {
                backgroundColor: '#fafafa',
            }
        }
    )
    useEffect(() => {
        if (checkAllDataAble(selectInfo)) {
            setLoading(true);
            getList().then( dd => {
                setTableData(dd);
                const columns: ColumnProps<ColumnRecord>[][] = [];
                const fir = selectInfo.dataSource[0];
                const groupColumn = selectInfo.groupColumn[fir];
                groupColumn.forEach((group,gI) => {
                    const column:ColumnProps<ColumnRecord>[] = [
                        {
                            title: '序号',
                            dataIndex: 'index',
                            render: (text, record, index) => index + 1,
                            align: 'center',
                            fixed: 'left',
                            width: 80,
                            onHeaderCell: HeaderStyle
                        },
                        {
                            title: getColumnName(group, fir),
                            dataIndex: 'group'+gI,
                            groupKey: 'group'+gI,
                            align: 'center',
                            width: 120,
                            fixed: 'left',
                            onHeaderCell: HeaderStyle
                        }
                    ];
                    selectInfo.sumColumn[fir].forEach((sum, sI) => {
                        if(selectInfo.sumCateColumn && selectInfo.sumCateColumn[fir]) {
                            const child:ColumnProps<ColumnRecord>[] = selectInfo.isShowYoY ? [
                                {
                                    title: '当前',
                                    dataIndex: 'sum' + sI,
                                    cate: 'sum',
                                    si: sI,
                                    width: '120px',
                                    align: 'center',
                                    groupKey: 'group'+gI,
                                    sorter: (a, b) => a && b ? a['sum' + sI] as number - b['sum' + sI] as number : 0,
                                    onHeaderCell: HeaderStyle,
                                    render: (text, record) => {
                                        return (
                                            text && text !== 0 ?
                                            <a className='sum-text' onClick={() => { showDetailHandle(record['sum' + sI + '_data'])}}>
                                                {textRender(text)}
                                                </a>
                                            : 0
                                        )
                                    }
                                },
                                {
                                    title: '去年同期',
                                    dataIndex: 'sumYoY' + sI,
                                    groupKey: 'group'+gI,
                                    cate: 'sum',
                                    width: '120px',
                                    align: 'center',
                                    si: sI,
                                    sorter: (a, b) => a && b ? a['sumYoY' + sI] as number - b['sumYoY' + sI] as number : 0,
                                    onHeaderCell: HeaderStyle,
                                    render: (text, record) => {
                                        return (
                                            text && text !== 0 ?
                                            <a className='sum-text' onClick={() => { showDetailHandle(record['sumYoY' + sI + '_data'])}}>{
                                                textRender(text)}</a>
                                            : 0
                                        )
                                    }
                                },
                                {
                                    title: '差额',
                                    dataIndex: 'sumDiff' + sI,
                                    groupKey: 'group'+gI,
                                    cate: 'sum',
                                    width: '120px',
                                    si: sI,
                                    sorter: (a, b) => a && b ? a['sumDiff' + sI] as number - b['sumDiff' + sI] as number : 0,
                                    onHeaderCell: HeaderStyle,
                                    render: (text, record) => {
                                        return (
                                            textRender(text)
                                        )
                                    }
                                }
                            ] : []
                            column.push({
                                title: getColumnName(sum, fir),
                                dataIndex: 'sum' + sI,
                                cate: 'sum',
                                groupKey: 'group'+gI,
                                align: 'center',
                                sorter: (a, b) => a && b ? a['sum' + sI] as number - b['sum' + sI] as number : 0,
                                children: child,
                                onHeaderCell: HeaderStyle,
                                render: (text, record) => {
                                    return (
                                        text && text != 0 ?
                                        <a className='sum-text' onClick={() => { showDetailHandle(record['sum' + sI + '_data'])}}>{textRender(text)}</a>
                                        : 0
                                    )
                                }
                            })
                            selectInfo.sumCateColumn[fir].forEach((sumCate, sCI) => {
                                const columnData = getColumnData(sumCate, fir) as IMultiSelectFieldMeta | ISingleSelectFieldMeta | IFormulaFieldMeta;
                                let options = [] as ISelectFieldOption[];
                                if (typeof (columnData as IMultiSelectFieldMeta | ISingleSelectFieldMeta ).property.options !== 'undefined') {
                                    options = (columnData as IMultiSelectFieldMeta | ISingleSelectFieldMeta ).property.options;
                                } else {
                        
                                    options = ((((columnData as IFormulaFieldMeta).property as IFormulaFieldProperty).dataType?.property as IFieldProperty) as ICommonSelectFieldProperty).options;
                                }
                                options.forEach((option, oI) => {
                                    if (option.name) {
                                        const child:ColumnProps<ColumnRecord>[] = selectInfo.isShowYoY ? [
                                            {
                                                title: '当前',
                                                dataIndex: 'sumCate'+ sI + '-' +sCI+'-' + oI,
                                                si: sI + '-' +sCI+'-' + oI,
                                                groupKey: 'group'+gI,
                                                cate: 'sumCate',
                                                width: '120px',
                                                align: 'center',
                                                onHeaderCell: HeaderStyle,
                                                sorter: (a, b) => a && b ? a['sumCate' + sI + '-' +sCI+'-' + oI] as number - b['sumCate' + sI + '-' +sCI+'-' + oI] as number : 0,
                                                render: (text, record) => {
                                                    return (
                                                        text && text !== 0 ?
                                                        <a className='sum-text' onClick={() => { showDetailHandle(record['sumCate'+ sI + '-' +sCI+'-' + oI + '_data'])}}>{textRender(text)}</a>
                                                        : 0
                                                    )
                                                }
                                            },
                                            {
                                                title: '去年同期',
                                                dataIndex: 'sumCateYoY' + sI + '-' +sCI+'-' + oI,
                                                groupKey: 'group'+gI,
                                                cate: 'sumCate',
                                                width: '120px',
                                                align: 'center',
                                                si: sI + '-' +sCI+'-' + oI,
                                                onHeaderCell: HeaderStyle,
                                                sorter: (a, b) => a && b ? a['sumCateYoY' + sI + '-' +sCI+'-' + oI] as number - b['sumCateYoY' + sI + '-' +sCI+'-' + oI] as number : 0,
                                                render: (text, record) => {
                                                    return (
                                                        text && text !== 0 ?
                                                        <a className='sum-text' onClick={() => { showDetailHandle(record['sumCateYoY' + sI + '-' +sCI+'-' + oI + '_data'])}}>{textRender(text)}</a>
                                                        : 0
                                                    )
                                                }
                                            },
                                            {
                                                title: '差额',
                                                dataIndex: 'sumCateDiff' + sI + '-' +sCI+'-' + oI,
                                                groupKey: 'group'+gI,
                                                cate: 'sumCate',
                                                width: '120px',
                                                si: sI + '-' +sCI+'-' + oI,
                                                onHeaderCell: HeaderStyle,
                                                sorter: (a, b) => a && b ? a['sumCateDiff' + sI + '-' +sCI +'-' + oI] as number - b['sumCateDiff' + sI + '-' +sCI+'-' + oI] as number : 0,
                                                render: (text, record) => {
                                                    return (
                                                       textRender(text)
                                                    )
                                                }
                                            }
                                        ] : []
                                        column.push({
                                            title: option.name,
                                            dataIndex: 'sumCate' + sI + '-' +sCI+'-' + oI,
                                            groupKey: 'group'+gI,
                                            cate: 'sumCate',
                                            align: 'center',
                                            sorter: (a, b) => a && b ? a['sumCate' + sI + '-' +sCI+'-' + oI] as number - b['sumCate' + sI + '-' +sCI+'-' + oI] as number : 0,
                                            children: child,
                                            onHeaderCell: HeaderStyle,
                                            render: (text, record) => {
                                                return (
                                                    text && text !== 0 ?
                                                    <a className='sum-text' onClick={() => { showDetailHandle(record['sumCate' + sI + '-' +sCI+'-' + oI + '_data'])}}>{textRender(text)}</a>
                                                    : 0
                                                )
                                            }
                                        })
                                    }
                                    
        
                                })
                            });
                        }else{
                            const child:ColumnProps<ColumnRecord>[] = selectInfo.isShowYoY ? [
                                {
                                    title: '当前',
                                    dataIndex: 'sum' + sI,
                                    si: sI,
                                    cate: 'sum',
                                    width: '120px',
                                    groupKey: 'group'+gI,
                                    sorter: (a, b) => a && b ? a['sum' + sI] as number - b['sum' + sI] as number : 0,
                                    onHeaderCell: HeaderStyle,
                                    render: (text, record) => {
                                        return (
                                            text && text !== 0 ?
                                            <a className='sum-text' onClick={() => { showDetailHandle(record['sum' + sI + '_data'])}}>{textRender(text)}</a>
                                            : 0
                                        )
                                    }
                                },
                                {
                                    title: '去年同期',
                                    dataIndex: 'sumYoY' + sI,
                                    groupKey: 'group'+gI,
                                    si: sI,
                                    width: '120px',
                                    cate: 'sum',
                                    sorter: (a, b) => a && b ? a['sumYoY' + sI] as number - b['sumYoY' + sI] as number : 0,
                                    onHeaderCell: HeaderStyle,
                                    render: (text, record) => {
                                        return (
                                            text && text !== 0 ?
                                            <a className='sum-text' onClick={() => { showDetailHandle(record['sumYoY' + sI + '_data'])}}>{textRender(text)}</a>
                                            : 0
                                        )
                                    }
                                },
                                {
                                    title: '差额',
                                    dataIndex: 'sumDiff' + sI,
                                    groupKey: 'group'+gI,
                                    si: sI,
                                    cate: 'sum',
                                    width: '120px',
                                    onHeaderCell: HeaderStyle,
                                    sorter: (a, b) => a && b ? a['sumDiff' + sI] as number - b['sumDiff' + sI] as number : 0,
                                    render: (text, record) => {
                                        return (
                                            textRender(text)
                                        )
                                    }
                                }
                            ] : []
                            column.push({
                                title: getColumnName(sum, fir),
                                dataIndex: 'sum' + sI,
                                cate: 'sum',
                                groupKey: 'group'+gI,
                                align: 'center',
                                sorter: (a, b) => a && b ? a['sum' + sI] as number - b['sum' + sI] as number : 0,
                                children: child,
                                onHeaderCell: HeaderStyle,
                                render: (text, record) => {
                                    return (
                                        text && text !== 0 ?
                                        <a className='sum-text' onClick={() => { showDetailHandle(record['sum' + sI + '_data'])}}>{textRender(text)}</a>
                                        : 0
                                    )
                                }
                            })
                        }
                    });
                    
                    columns.push(column);
                })
                setTableColumns(columns);
                filterData(dd, columns);
                setLoading(false);
            });
        }else {
            if (loading) {
                Toast.warning('数据加载中')
            }
        }
    }, [selectInfo.dataSource, selectInfo.dateColumn, selectInfo.groupColumn, selectInfo.sumColumn,selectInfo.isShowYoY, filterDate, selectInfo.dataFilter]);
    return (
        <>
            <Tabs activeKey={activeKey} onTabClick={(key) => { setActiveKey(key);}}>
                <TabPane tab="表格" itemKey="1">
                    <div className="view">
                        <Spin spinning={loading} style={{ width: '100%'}}>
                            {
                                tableColumns && tableColumns.length > 0 && 
                                    tableColumns.map(
                                        (column, index) => (
                                            (
                                                typeof filterTableData[index + 1] === 'undefined' ||
                                                (typeof filterTableData[index + 1] !=='undefined' && filterTableData[index + 1].length > 1)
                                            ) &&
                                            <Table
                                                key={index}
                                                loading={loading}
                                                className="table"
                                                bordered={true}
                                                columns={column}
                                                pagination={false}
                                                resizable={true}
                                                sticky={{ top: 0}}
                                                scroll={{ x: '100%'}}
                                                dataSource={ filterTableData[index] }
                                                style={{ marginBottom: 50 }}
                                            />
                                        )
                                    )
                                }
                        </Spin>
                    </div>
                </TabPane>
                <TabPane tab="图表" itemKey="2">
                    <div className='view'>
                        <Spin spinning={loading} style={{ width: '100%'}}>
                            <Space wrap={true} align='end'>
                            {
                                tableColumns && tableColumns.length > 0 && 
                                    tableColumns.map(
                                        (column, index) => (
                                            (
                                                typeof filterTableData[index + 1] === 'undefined' ||
                                                (typeof filterTableData[index + 1] !=='undefined' && filterTableData[index + 1].length > 1)
                                            ) &&
                                            <ChartView key={index + 'charts'} data={filterTableData[index]} column={column} selectInfo={selectInfo} />
                                        )
                                    )
                            }
                            </Space>
                        </Spin>
                    </div>
                </TabPane>
            </Tabs>
            <Modal title="展示详情" visible={sideSheetShow} onCancel={() => {setSideSheetShow(false)}} size='large' footer={null} bodyStyle={{height: '500px'}}>
                <DetailView data={detailData}  />
            </Modal>
        </>
    )
}
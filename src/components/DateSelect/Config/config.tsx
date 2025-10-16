import { useState, useEffect } from 'react';
import './style.css';
import { Select, Form, Tooltip, Spin, TabPane, Tabs, Collapse, Button, Tag, withField } from '@douyinfe/semi-ui';
import { IconHelpCircle } from '@douyinfe/semi-icons';
import { DashboardState, base, ITableMeta, dashboard, IFieldMeta, IConfig, IFilterInfo, IFormulaFieldMeta, IFieldProperty, IFormulaFieldProperty } from '@lark-base-open/js-sdk';
import DataFilter from '../DataFilter';

export interface DateSelectConfigInfo {
    dataSource: string[];
    dateColumn: {[sourceId: string]: string};
    groupColumn: {[sourceId: string]: string[]};
    sumColumn: {[sourceId: string]: string[]};
    usedColumn: {[sourceId: string]: IFieldMeta[]};
    isShowYoY: boolean;
    isUseSumCate: boolean;
    sumCateColumn?:{[sourceId: string]: string[]};
    dataFilter:{[sourceId: string]: IFilterInfo};
    decimalDigits?: number;
    numberScale?: number;
}
export interface DateSelectConfigProps {
    config?: DateSelectConfigInfo;
    onChange: (config: DateSelectConfigInfo) => void;
}

export function checkAllDataAble(form: DateSelectConfigInfo) {
    let r = true;
    if (form.dataSource && form.dataSource.length > 0) {
        form.dataSource.forEach(item => {
            if (!form.dateColumn || !form.groupColumn || !form.sumColumn) {
                r = false;
                return r;
            }
            if(typeof form.dateColumn[item] === 'undefined'){ 
                r = false;
                return r;
            }
            if (typeof form.groupColumn[item] === 'undefined'){ 
                r = false;
                return r;
            }
            if (typeof form.sumColumn[item] === 'undefined'){ 
                r = false;
                return r;
            }
        })
    }else {
        r = false;
    }
    return r;
}
export default function DateSelectConfig(props: DateSelectConfigProps){
    const [ table, setTable ] = useState<ITableMeta[]>(
        []
    );
    const [ dateColumns, setDateColumns ] = useState<{[key: string]: IFieldMeta[]}>(
        {}
    )
    const [ loading, setLoading ] = useState(false);
    const isCreate = DashboardState.Create === dashboard.state;
    const isConfig = DashboardState.Config === dashboard.state;
    const initValues: DateSelectConfigInfo = {
        dataSource: [],
        dateColumn: {},
        groupColumn: {},
        sumColumn: {},
        usedColumn: {},
        isShowYoY: true,
        isUseSumCate: false,
        dataFilter: {},
        decimalDigits: 2,
        numberScale: 1,
    };
    const [ form, setForm ] = useState<DateSelectConfigInfo>(initValues)
    useEffect(() => {
        base.getTableMetaList().then(res => {
            setTable(res);
        });
    }, [isCreate]);
    useEffect(() => {
        if(isConfig) {
            setLoading(true);
            dashboard.getConfig().then((res: IConfig) => {
                if (res.customConfig) {
                    const customConfig: DateSelectConfigInfo = JSON.parse(JSON.stringify(res.customConfig));
                    getDateColumns(customConfig).then(() => {
                        setForm({...initValues, ...customConfig});
                        setTimeout(() => {
                            setLoading(false);
                        }, 3000)
                    })
                }
            })
        }
    }, [isConfig])
    
    function getUsedColumn(): {[key: string]: IFieldMeta[]} {
        const t: { [key:string]: IFieldMeta[]} = {}
        if (Object.keys(dateColumns).length > 0){
            form.dataSource.forEach((sourceItem) => {
                if (dateColumns[sourceItem]) {
                    dateColumns[sourceItem].forEach((columnItem) => {
                        if(t[sourceItem] === undefined) {
                            t[sourceItem] = [];
                        }
                        if (form.dateColumn[sourceItem] === columnItem.id) {
                            t[sourceItem].push(columnItem);
                        }
                        if (form.groupColumn[sourceItem].indexOf(columnItem.id) > -1) {
                            t[sourceItem].push(columnItem);
                        }
                        if (form.sumColumn[sourceItem].indexOf(columnItem.id) > -1) {
                            t[sourceItem].push(columnItem);
                        }
                        if (form.sumCateColumn && form.sumCateColumn[sourceItem] && form.sumCateColumn[sourceItem].indexOf(columnItem.id) > -1) {
                            t[sourceItem].push(columnItem);
                        }
                    })
                }
            })
        };
        return t;
    }
    function getDateColumns(value: DateSelectConfigInfo) {
        return new Promise((resolve) => {
            const l = value.dataSource.length;
            const dd: {[key:string]: IFieldMeta[]} = {};
            value.dataSource.forEach((item, index) => {
                base.getTableById(item).then((res) => {
                    res.getFieldMetaList().then((mr) => {
                        dd[item] = mr;
                        if(l - 1 === index) {
                            setDateColumns(dd);
                            resolve(dd);
                        }
                    })
                })
            })
        })
       
    }
    const submitHandle = (value: DateSelectConfigInfo) => {
        if (!loading) {
            let dd = JSON.parse(JSON.stringify(form));
            Object.keys(value).forEach((key) => {
                dd[key] = value[key as keyof DateSelectConfigInfo];
            })
            setForm(dd);
            if (value.dataSource && value.dataSource.length > 0) {
                getDateColumns(form);
            }
            if(dd.dataSource && dd.dataSource.length > 0) {
                if (checkAllDataAble(dd) === true){
                    if(Object.keys(dateColumns).length > 0) {
                        props.onChange({...dd, usedColumn: getUsedColumn()});
                    } else {
                        props.onChange({...dd});
                    }
                }
            }
        }
    };
    function getResourceName(key: string) {
       const tt = table.find((item) => item.id === key)
       return tt ? tt.name : ''
    }
    return (
        <div className="config-panel">
            <Tabs type='line'>
                <TabPane tab="基本信息" itemKey="basic">
                { !loading ?  <Form onChange={ (formState) => submitHandle(formState.values) } initValues={form}>
                    <Form.Section text={<Tooltip position='bottom' content="可以多选，但是请选择同一类型的表格即后面要使用的字段存在重合，一致性"><IconHelpCircle />选择数据</Tooltip>}>
                        <Form.Select multiple filter label="数据源" field="dataSource" style={{ width: '100%' }} rules={
                            [{ required: true, message: '请选择数据源' }]
                        }>
                            {
                            table.length> 0 && table?.map(item => (
                                    <Select.Option value={item.id} key={'dataSource' + item.id}>{item.name}</Select.Option>
                                ))
                            }
                        </Form.Select>
                    </Form.Section>
                    <Form.Section text='数据范围'>
                        <Collapse>
                        {
                            form.dataSource && form.dataSource.length>0 &&
                            form.dataSource.map(item => (
                                <DataFilter field={'dataFilter.'+ item} label={getResourceName(item)} resourceId={item} key={'dataFilter.'+ item} dataColumns={dateColumns[item]}/>
                            ))
                        }
                        </Collapse>
                        
                    </Form.Section>
                    <Form.Section text={<Tooltip content="选择对应表单的可以用于时间筛选的字段"><IconHelpCircle />选择时间筛选字段</Tooltip>}>
                    {
                        form.dataSource && form.dataSource.length>0 &&
                        form.dataSource.map(item => (
                            <Form.Select filter label={getResourceName(item)} key={item} field={ 'dateColumn.'+ item} style={{ width: '100%' }} rules={
                                [{ required: true, message: '请选择对应的时间字段' }]
                            }>
                                { dateColumns[item] && dateColumns[item].map(it => (
                                [5, 1001].indexOf(it.type) > -1 && <Select.Option value={it.id} key={it.id}>{it.name}</Select.Option>
                                ))}
                            </Form.Select>
                        ))
                    }
                    </Form.Section>
                    <Form.Section text={<Tooltip content="可以多选，会按照选择顺序进行展示，所有表单数据量要一致"><IconHelpCircle />选择分层查看数据</Tooltip>}>
                    {
                        form.dataSource && form.dataSource.length>0 &&
                        form.dataSource.map(item => (
                            <Form.Select multiple filter label={getResourceName(item)} key={item} field={ 'groupColumn.'+ item} style={{ width: '100%' }} rules={
                                [{ required: true, message: '请选择分层字段' }]
                            }>
                                { dateColumns[item] && dateColumns[item].map(it => (
                                    <Select.Option value={it.id} key={it.id}>{it.name}</Select.Option>
                                ))}
                            </Form.Select>))
                    }
                    </Form.Section>
                    <Form.Section text={<Tooltip content="可以多选，会按照选择顺序进行展示，所有表单数据量要一致"><IconHelpCircle />选择汇总字段</Tooltip>}>
                    {
                        form.dataSource && form.dataSource.length>0 &&
                        form.dataSource.map(item => (
                            <Form.Select multiple filter label={getResourceName(item)} key={item} field={ 'sumColumn.'+ item} style={{ width: '100%' }} rules={
                                [{ required: true, message: '请选择汇总字段' }]
                            }>
                                { dateColumns[item] && dateColumns[item].map(it => (
                                ([1,2,20].indexOf(it.type)>-1) && <Select.Option value={it.id} key={it.id}>{it.name}</Select.Option>
                                ))}
                            </Form.Select>))
                    }
                    </Form.Section>
                    <Form.Section text={<Tooltip content="可以多选，会按照选择顺序进行展示，所有表单数据量要一致"><IconHelpCircle />分组聚合</Tooltip>}>
                    <Form.Switch label="分组聚合" field='isUseSumCate'/>
                    {
                        form.dataSource && form.dataSource.length>0 && form.isUseSumCate &&
                        form.dataSource.map(item => (
                            <Form.Select multiple filter label={getResourceName(item)} key={item} field={ 'sumCateColumn.'+ item} style={{ width: '100%' }} rules={
                                [{ required: true, message: '分组聚合字段' }]
                            }>
                                { dateColumns[item] && dateColumns[item].map(it => (
                                    (
                                        ([3,4].indexOf(it.type)>-1) || 
                                        (it.type === 20 && (it as IFormulaFieldMeta).property.dataType?.type && 
                                        [3,4].indexOf((it as IFormulaFieldMeta).property.dataType?.type as number) > -1 &&
                                        (it as IFormulaFieldMeta).property.dataType?.property
                                       )
                                    )
                                     &&  <Select.Option value={it.id} key={it.id}>{it.name}</Select.Option>
                                ))}
                            </Form.Select>))
                    }
                    </Form.Section>
                    <Form.Switch label="是否显示同比数据" field="isShowYoY" />
                    <Form.InputNumber label="保留小数位数" field='decimalDigits' />
                    <Form.Select label="单位" field='numberScale'  optionList={[
                        { label: '万', value: 10000 },
                        { label: '千', value: 1000 },
                        { label: '个', value: 1 },
                    ]} />
                </Form>
                :<Spin spinning={loading} tip="加载中..." style={ {width: '100%', height: '80%' } } />
                }
                </TabPane>
            </Tabs>
           
        </div>
    )
}

import { CommonFieldProps } from '@douyinfe/semi-ui/lib/es/form/interface';
import { withField, Modal, Select, Input, DatePicker, Tag } from '@douyinfe/semi-ui';
import { IconClose} from '@douyinfe/semi-icons';
import { IFilterInfo, FilterInfoCondition, IFieldMeta, FilterConjunction, ISingleSelectFieldMeta, IMultiSelectFieldMeta } from "@lark-base-open/js-sdk";
import { useState } from 'react';
import './styles.scss';
export interface DataFilterProps {
    value?: IFilterInfo;
    onChange?: (value: IFilterInfo) => void;
    fieldProps?: CommonFieldProps;
    className?: string;
    resourceId?: string;
    dataColumns: IFieldMeta[];
}

export function DataFilter(props: DataFilterProps) {
    const [ visible, setVisible ] = useState(false);
    const showDialog = () => {
        setVisible(true);
    }
    const [ form, setForm ] = useState<FilterInfoCondition[]>(props.value?.conditions || [])
    const [ conjunction, setConjunction ] = useState<FilterConjunction>(props.value?.conjunction || FilterConjunction.And);
    const addCondition = () => {
        const formData = JSON.parse(JSON.stringify(form));
        formData.push({
            value: '',
            operator: 'is',
            fieldId: props.dataColumns[0].id,
            fieldType: props.dataColumns[0].type
        });
        setForm(formData);
    }
    function removeCondition (index: number) {
        const formData = JSON.parse(JSON.stringify(form));
        formData.splice(index, 1);
        setForm(formData);
    }
    function handleChange(value: string|number|undefined|null|number[]|string[], index: number, type:'operator'| 'fieldId' | 'fieldType'| 'value'="fieldId") {
        const formData = JSON.parse(JSON.stringify(form));
        formData[index][type] = value;
        if(type === 'fieldId') {
            formData[index].fieldType = props.dataColumns.find((item: IFieldMeta) => item.id === value)?.type;
            formData[index].operator = 'is';
            formData[index].value = '';
        }
        setForm(formData);
    }
    function ableOperator(fieldType: number, operator: string) {
        let ableNumber: number[] = [];
        switch (operator) {
           case 'is':
               ableNumber = [7,1005,5,1001,1002, 11,1003,1004,21,18,20,23,22,19,4,3,13,1,2,15,99003,99001,99002,99005,99004];
               break;
           case 'isNot':
                ableNumber = [1005,11,1003,1004,21,18,20,23,22,19,4,3,13,1,2,15,99003,99001,99002,99005,99004];
                break;
           case 'contains':
                ableNumber = [11,1003,1004,21,18,20,23,22,19,4,13,1,15,99001,99005];
                break;
           case 'doesNotContain':
                ableNumber = [11,1003,1004,21,18,20,23,22,19,4,13,1,15,99001,99005];
                break;
           case 'isEmpty':
                ableNumber = [17, 1005,5,1001,1002,11,1003,1004,21,18,20,23,22,19,4,13,1,2,15,99003,99001,99002,99005,99004];
                break;
           case 'isNotEmpty':
                ableNumber = [17, 1005,5,1001,1002,11,1003,1004,21,18,20,23,22,19,4,13,1,2,15,99003,99001,99002,99005,99004];
                break;
           case 'isGreater':
                ableNumber = [1005,5,1001,1002,19,2,99003,99002,99004];
                break;
            case 'isGreaterEqual':
                ableNumber = [1005,19,2,99003,99002,99004];
                break;
            case 'isLess':
                ableNumber = [1005,5,1001,1002,19,2,99003,99002,99004];
                break;
            case 'isLessEqual':
                ableNumber = [1005,19,2,99003,99002,99004];
                break;    
        }
        return ableNumber.indexOf(fieldType) > -1
    }
    function handleOk() {
        if (props.onChange) {
            props.onChange({
                conjunction: conjunction,
                conditions: form
            })
        }
        setVisible(false);
    }
    function getColumnName(fieldId: string) {
       if (props.dataColumns) {
           return props.dataColumns.find((item) => item.id === fieldId)?.name;
       }
       return '';
    }
    return (
        <div className={'data-filter ' + props.className}>
            <div className='data-filter-title'>
                {
                    form && form.length > 0 && form.map((item, index) => (
                        <Tag style={{margin:'5px'}}>{ getColumnName(item.fieldId)}</Tag>
                    ))
                }
            </div>
            <div className='data-filter-btn'>
                <span onClick={showDialog}>筛选</span>
            </div>
            <Modal title="设置筛选条件" size="medium" visible={visible} mask={false} onCancel={() => setVisible(false)} onOk={() =>handleOk()}>
                { form && form.length>1 && <div className='conjunction'>
                        符合以下<Select value={ conjunction } size='small' onChange={(value) => { setConjunction(value as unknown as FilterConjunction);}}>
                            <Select.Option value="and">所有</Select.Option>
                            <Select.Option value="or">任一</Select.Option>
                            </Select>条件
                    </div>
                }
                {
                    form && form.length > 0 && form.map((item, index) => (
                        <div className='data-filter-item' key={index}>
                            <div className='data-filter-item-column'>
                                <Select value={item.fieldId} filter onChange={(value) => { handleChange(value as string, index, 'fieldId')}} style={{width: '100%'}}>
                                {
                                    props.dataColumns && props.dataColumns.length > 0 && props.dataColumns.map((col, idx) => (
                                        <Select.Option value={col.id} key={idx}>{col.name}</Select.Option>
                                    ))
                                }
                                </Select>
                            </div>
                            <div className='data-filter-item-operator'>
                                <Select value={item.operator} filter onChange={(value) => { handleChange(value as string, index, 'operator')}}>
                                   {item.fieldType && ableOperator(item.fieldType, 'is') && <Select.Option value='is'>等于</Select.Option>}
                                    {item.fieldType && ableOperator(item.fieldType,'isNot') && <Select.Option value='isNot'>不等于</Select.Option>}
                                    {item.fieldType && ableOperator(item.fieldType,'contains') && <Select.Option value='contains'>包含</Select.Option>}
                                    {item.fieldType && ableOperator(item.fieldType,'doesNotContain') && <Select.Option value='doesNotContain'>不包含</Select.Option>}
                                    {item.fieldType && ableOperator(item.fieldType,'isEmpty') && <Select.Option value='isEmpty'>为空</Select.Option>}
                                    {item.fieldType && ableOperator(item.fieldType,'isNotEmpty') && <Select.Option value='isNotEmpty'>不为空</Select.Option>}
                                    {item.fieldType && ableOperator(item.fieldType,'isGreater') && <Select.Option value='isGreater'>大于</Select.Option>}
                                    {item.fieldType && ableOperator(item.fieldType,'isGreaterEqual') && <Select.Option value='isGreaterEqual'>大于或等于</Select.Option>}
                                    {item.fieldType && ableOperator(item.fieldType,'isLess') && <Select.Option value='isLess'>小于</Select.Option>}
                                    {item.fieldType && ableOperator(item.fieldType,'isLessEqual') && <Select.Option value='isLessEqual'>小于或等于</Select.Option>}
                                </Select>
                            </div>
                            <div className='data-filter-item-value'>
                               {
                                 item.operator === 'isEmpty' || item.operator === 'isNotEmpty'? '' :
                                 item.fieldType === 5 ?
                                 <DatePicker type='dateTime' value={ item.value ? new Date(item.value as number) : ''} onChange={(value) => { handleChange((value as Date).getTime(), index, 'value')}} />
                                 : [3, 4].indexOf(item.fieldType as number) > -1 ?
                                 <Select 
                                    filter
                                    multiple={item.operator === 'is' || item.operator === 'isNot' ? false : true }
                                    value={ item.value ? item.value as string[]|string : ''}
                                    style={{width: '200px'}}
                                    maxTagCount={2}
                                    ellipsisTrigger={true}
                                    onChange={(value) => { handleChange(value as string|string[], index ,'value')}}>
                                    {(props.dataColumns.find(v => v.id === item.fieldId) as IMultiSelectFieldMeta|ISingleSelectFieldMeta).property.options.map((opt) => (
                                        <Select.Option value={opt.id} key={opt.id}>{opt.name}</Select.Option>
                                    ))}
                                 </Select>
                                 :<Input value={item.value ? item.value as string|number : ''} onChange={(value) => { handleChange(value, index, 'value')}} />
                               } 
                            </div>
                            
                            <div className='data-filter-item-remove' onClick={() => removeCondition(index)}>
                                <IconClose />
                            </div>
                        </div>
                    ))
                }
                <div className='data-filter-add-condition' onClick={() => addCondition()}>+添加条件</div>
            </Modal>
        </div>
    )
}

export default withField(DataFilter);
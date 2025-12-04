import './style.scss';
import React, { useLayoutEffect, useMemo } from 'react';
import { dashboard, bitable, DashboardState, IConfig } from "@lark-base-open/js-sdk";
import { Button, DatePicker, ConfigProvider, Space, Tabs } from '@douyinfe/semi-ui';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useConfig } from '../../hooks';
import dayjs from 'dayjs';
import classnames from 'classnames'
import { useTranslation } from 'react-i18next';
import { TFunction } from 'i18next/typescript/t';
import DateSelectConfig, { DateSelectConfigInfo } from './Config/config';
import DateSelectViewShow from './View/DateSelectView';

import zh_CN from '@douyinfe/semi-ui/lib/es/locale/source/zh_CN';

interface SelectProps {
  bgColor?: string;
  selectDate: Date[];
}
export enum DateSelectType {
  Table = 'table',
  Chart = 'chart'
}
export default function DateSelect(props: { bgColor?: string }) {
  const isCreate = dashboard.state === DashboardState.Create || true;
  const isView = dashboard.state === DashboardState.View;
  const isConfig = dashboard.state === DashboardState.Config;
  const isFullscreen = dashboard.state === DashboardState.FullScreen;
  const [selectType, setSelectType] = useState<DateSelectType>(DateSelectType.Table)
  const [filterDate, setFilterDate] = useState<Date[]>([
    dayjs().startOf('month').toDate(),
    dayjs().endOf('month').toDate(),
  ]);
  const [ selectInfo, setSelectInfo ] = useState<DateSelectConfigInfo>({
    dataSource: [],
    dateColumn: {},
    groupColumn: {},
    sumColumn: {},
    usedColumn: {},
    isShowYoY: true,
    isUseSumCate: false,
    dataFilter: {},
    decimalDigits: 2
  });
  function dateCallback(value: Date[]) {
    setFilterDate(value);
  }
  function configChange(value: DateSelectConfigInfo) {
    setSelectInfo(value);
  }
  useConfig((config) => {
    setSelectInfo(config.customConfig);
  })
  return (
    <ConfigProvider locale={zh_CN}>
      <main style={{backgroundColor: props.bgColor}} className={classnames({'main-config': isConfig, 'main': true})}>
        <div className="content">
          <Space>
            <DateSelectView  callback={ dateCallback}/>
          </Space>
          <DateSelectViewShow filterDate={filterDate} selectInfo={selectInfo} />
        </div>
        {(!isView && !isFullscreen) && <div className='config-setting'>
          <DateSelectConfig onChange={configChange} />
          <div className='config-sure'>
            <Button theme='solid' type='primary' onClick={() => {
              dashboard.saveConfig(
                {
                  dataConditions: [
                    {
                      tableId: selectInfo.dataSource[0],
                    }
                  ],
                  customConfig: selectInfo as Record<string, any>
                }
              );
            }}>
              确定
            </Button>
          </div>
          
        </div>}
      </main>
    </ConfigProvider>
  )
}
function DateSelectView(props: { callback: (value: Date[]) => void}) {
  const presets = [
    { text: '今天', start: dayjs().startOf('day').toDate(), end: dayjs().endOf('day').toDate() },
    { text: '昨天', start: dayjs().subtract(1, 'day').startOf('day').toDate(), end: dayjs().subtract(1, 'day').endOf('day').toDate() },
    { text: '本周', start: dayjs().startOf('week').add(1, 'day').toDate(), end: dayjs().endOf('week').add(1, 'day').toDate() },
    { text: '上周', start: dayjs().subtract(1, 'week').startOf('week').add(1, 'day').toDate(), end: dayjs().subtract(1, 'week').endOf('week').add(1, 'day').toDate() },
    { text: '本月', start: dayjs().startOf('month').toDate(), end: dayjs().endOf('month').toDate() },
    { text: '上月', start: dayjs().subtract(1, 'month').startOf('month').toDate(), end: dayjs().subtract(1, 'month').endOf('month').toDate() },
    { text: '本年', start: dayjs().startOf('year').toDate(), end: dayjs().endOf('year').toDate() },
    { text: '去年', start: dayjs().subtract(1, 'year').startOf('year').toDate(), end: dayjs().subtract(1, 'year').endOf('year').toDate() },
    { text: '上半年', start: dayjs().startOf('year').toDate(), end: dayjs().month(5).endOf('month').toDate() },
    { text: '下半年', start: dayjs().month(6).startOf('month').toDate(), end: dayjs().endOf('year').toDate() },
    { text: '一季度', start: dayjs().startOf('year').toDate(), end: dayjs().month(2).endOf('month').toDate() },
    { text: '二季度', start: dayjs().month(3).startOf('month').toDate(), end: dayjs().month(5).endOf('month').toDate() },
    { text: '三季度', start: dayjs().month(6).startOf('month').toDate(), end: dayjs().month(8).endOf('month').toDate() },
    { text: '四季度', start: dayjs().month(9).startOf('month').toDate(), end: dayjs().endOf('year').toDate() },
  ]
  const [date, setDate] = useState<Date[]>(
    [
      dayjs().startOf('month').toDate(),
      dayjs().endOf('month').toDate(),
    ]
  )
  const changeDate = (date: Date[]) => {
    if (date && date.length === 2) {
      setDate(date as Date[]);
    }
  }
  return (
    <div className='date-select'>
     <DatePicker style={{ margin: 10, border: '1px solid #ccc' }} type='dateTimeRange' presets={presets} presetPosition='left' defaultValue={ date } onChange={ (date) => changeDate(date as Date[]) } />
      <Button theme='solid' type='primary' onClick={() => {
        props.callback(date);
      }}>
        搜索
      </Button>
    </div>
  )
}
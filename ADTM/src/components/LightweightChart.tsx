import React, { useEffect, useRef } from 'react';
import { createChart, ColorType, IChartApi, ISeriesApi, CandlestickSeries, createSeriesMarkers } from 'lightweight-charts';
import { MarketTick } from '../engine/types';

interface LightweightChartProps {
  data: MarketTick[];
  trades: any[];
}

export default function LightweightChart({ data, trades }: LightweightChartProps) {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const markersRef = useRef<any>(null);

  useEffect(() => {
    if (!chartContainerRef.current) return;

    const handleResize = () => {
      if (chartContainerRef.current && chartRef.current) {
        chartRef.current.applyOptions({
          width: chartContainerRef.current.clientWidth,
          height: chartContainerRef.current.clientHeight,
        });
      }
    };

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: '#0f172a' },
        textColor: '#94a3b8',
      },
      grid: {
        vertLines: { color: '#1e293b' },
        horzLines: { color: '#1e293b' },
      },
      width: chartContainerRef.current.clientWidth,
      height: chartContainerRef.current.clientHeight,
      timeScale: {
        timeVisible: true,
        secondsVisible: true,
      },
    });

    chartRef.current = chart;

    const candlestickSeries = chart.addSeries(CandlestickSeries, {
      upColor: '#10b981',
      downColor: '#ef4444',
      borderVisible: false,
      wickUpColor: '#10b981',
      wickDownColor: '#ef4444',
    });
    
    seriesRef.current = candlestickSeries;
    markersRef.current = createSeriesMarkers(candlestickSeries);

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      chart.remove();
    };
  }, []);

  const lastTimeRef = useRef<number>(0);
  const priceLinesRef = useRef<any[]>([]);

  useEffect(() => {
    if (!seriesRef.current || data.length === 0) return;

    const formattedData = data.map(tick => ({
      time: Math.floor(tick.timestamp / 1000) as any,
      open: tick.open,
      high: tick.high,
      low: tick.low,
      close: tick.close,
    }));

    // Ensure data is sorted by time and unique
    const uniqueData = Array.from(new Map(formattedData.map(item => [item.time, item])).values());
    uniqueData.sort((a, b) => a.time - b.time);

    // If it's the first render or data length is large (initial load), use setData
    // Otherwise, use update for the last item to preserve zoom state
    const lastTick = uniqueData[uniqueData.length - 1];
    
    // Check if we need a full reset (e.g. game reset or first load)
    if (lastTimeRef.current === 0 || uniqueData.length < 10 || lastTick.time < lastTimeRef.current) {
      seriesRef.current.setData(uniqueData);
      if (uniqueData.length > 0) {
        lastTimeRef.current = lastTick.time;
      }
    } else {
      if (lastTick && lastTick.time >= lastTimeRef.current) {
        seriesRef.current.update(lastTick);
        lastTimeRef.current = lastTick.time;
      }
    }
    
    // Add trade markers
    const markers: any[] = [];
    
    // Clear existing price lines
    // lightweight-charts doesn't have a getPriceLines method, so we need to track them or just recreate the series
    // Actually, we can just keep track of them in a ref
    
    trades.forEach(trade => {
      // If trade has entryTime, use it, otherwise use lastTick.time
      const tradeTime = trade.entryTime ? Math.floor(trade.entryTime / 1000) : lastTick.time;
      
      if (trade.direction === 'BUY') {
        markers.push({
          time: tradeTime,
          position: 'belowBar',
          color: '#3b82f6',
          shape: 'arrowUp',
          text: `BUY @ ${trade.entryPrice.toFixed(4)}`,
        });
      } else {
        markers.push({
          time: tradeTime,
          position: 'aboveBar',
          color: '#ef4444',
          shape: 'arrowDown',
          text: `SELL @ ${trade.entryPrice.toFixed(4)}`,
        });
      }
    });
    
    // Sort markers by time (required by lightweight-charts)
    markers.sort((a, b) => a.time - b.time);
    if (markersRef.current) {
      markersRef.current.setMarkers(markers);
    }
    
    // Manage Price Lines
    priceLinesRef.current.forEach(line => seriesRef.current?.removePriceLine(line));
    priceLinesRef.current = [];
    
    trades.forEach(trade => {
      if (!seriesRef.current) return;
      
      // Entry Line
      priceLinesRef.current.push(seriesRef.current.createPriceLine({
        price: trade.entryPrice,
        color: '#3b82f6',
        lineWidth: 1,
        lineStyle: 2 as any, // Dashed
        axisLabelVisible: true,
        title: `${trade.direction} Entry`,
      }));
      
      // SL Line
      if (trade.stopLoss) {
        priceLinesRef.current.push(seriesRef.current.createPriceLine({
          price: trade.stopLoss,
          color: '#ef4444',
          lineWidth: 1,
          lineStyle: 1 as any, // Dotted
          axisLabelVisible: true,
          title: 'SL',
        }));
      }
      
      // TP Line
      if (trade.takeProfit) {
        priceLinesRef.current.push(seriesRef.current.createPriceLine({
          price: trade.takeProfit,
          color: '#10b981',
          lineWidth: 1,
          lineStyle: 1 as any, // Dotted
          axisLabelVisible: true,
          title: 'TP',
        }));
      }
    });

  }, [data, trades]);

  return <div ref={chartContainerRef} style={{ width: '100%', height: '100%' }} />;
}

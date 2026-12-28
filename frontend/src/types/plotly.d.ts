declare module 'plotly.js-dist-min' {
  export interface PlotlyTrace {
    x?: number[];
    y?: number[];
    type?: 'scatter';
    mode?: 'lines' | 'markers' | 'lines+markers';
    name?: string;
    line?: {
      color?: string;
      width?: number;
      dash?: 'solid' | 'dot' | 'dash' | 'longdash';
      shape?: 'linear' | 'spline';
    };
    hovertemplate?: string;
    yaxis?: string;
    fill?: 'none' | 'tozeroy';
    fillcolor?: string;
  }

  export interface PlotlyLayout {
    paper_bgcolor?: string;
    plot_bgcolor?: string;
    font?: { family?: string; color?: string; size?: number };
    margin?: { l?: number; r?: number; t?: number; b?: number; pad?: number };
    autosize?: boolean;
    hovermode?: 'x unified' | 'closest' | 'x';
    showlegend?: boolean;
    legend?: {
      orientation?: 'h' | 'v';
      x?: number;
      y?: number;
      xanchor?: 'left' | 'center' | 'right';
      yanchor?: 'top' | 'middle' | 'bottom';
      font?: { color?: string; size?: number };
    };
    xaxis?: Record<string, unknown>;
    yaxis?: Record<string, unknown>;
    yaxis2?: Record<string, unknown>;
    grid?: { rows?: number; columns?: number; pattern?: 'independent' | 'coupled' };
  }

  export interface PlotlyConfig {
    responsive?: boolean;
    displaylogo?: boolean;
    modeBarButtonsToRemove?: string[];
  }

  export interface PlotlyPlots {
    resize: (root: HTMLElement) => void;
  }

  const Plotly: {
    react: (
      root: HTMLElement,
      data: PlotlyTrace[],
      layout?: PlotlyLayout,
      config?: PlotlyConfig
    ) => Promise<HTMLElement>;
    purge: (root: HTMLElement) => void;
    Plots: PlotlyPlots;
  };

  export default Plotly;
}

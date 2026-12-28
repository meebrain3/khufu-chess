import React from 'react';

type Props = Record<string, any>;

const make = (tag: string) => {
  const Component = ({ children, ...props }: Props & { children?: React.ReactNode }) =>
    React.createElement(tag, props, children);
  Component.displayName = `Svg${tag}`;
  return Component;
};

export const Svg = ({ children, width, height, viewBox, ...rest }: Props) => (
  <svg width={width} height={height} viewBox={viewBox} xmlns="http://www.w3.org/2000/svg" {...rest}>
    {children}
  </svg>
);
export const G = make('g');
export const Path = make('path');
export const Circle = make('circle');
export const Ellipse = make('ellipse');
export const Rect = make('rect');
export const Line = make('line');
export const Polygon = make('polygon');
export const Polyline = make('polyline');
export const Text = make('text');

export default Svg;

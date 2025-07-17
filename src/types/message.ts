import { AppRouter } from '@/trpc';
import { inferRouterOutputs } from '@trpc/server';
import * as React from 'react';


type RouterOutput = inferRouterOutputs<AppRouter>;

type Message = RouterOutput['getFileMessages']['messages'];

type OmitText = Omit<Message[number], 'text'>;

type ExtendedText = {
  text: string | React.ReactElement;
};

export type ExtendedMessage = OmitText & ExtendedText;

// Utility: type guard for ExtendedMessage
export function isExtendedMessage(msg: unknown): msg is ExtendedMessage {
  return typeof msg === 'object' && msg !== null && 'text' in msg;
}
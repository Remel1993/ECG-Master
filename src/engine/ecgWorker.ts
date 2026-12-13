import { EcgParameters, LeadName, StandardLeadName } from '../types/ecg';
import { generateTwelveLeadChunk, sampleLeadAtTime } from './ecgMath';

export interface WorkerGenerateRequest {
  type: 'generate_single' | 'generate_twelve';
  requestId: number;
  startTimeSec: number;
  sampleCount: number;
  samplingRateHz: number;
  lead: LeadName;
  params: EcgParameters;
}

export interface WorkerSingleResponse {
  type: 'single_chunk';
  requestId: number;
  startTimeSec: number;
  samples: Float32Array;
}

export interface WorkerTwelveResponse {
  type: 'twelve_chunk';
  requestId: number;
  startTimeSec: number;
  buffers: Record<StandardLeadName, Float32Array>;
}

self.onmessage = (event: MessageEvent<WorkerGenerateRequest>) => {
  const msg = event.data;
  const dt = 1 / msg.samplingRateHz;

  if (msg.type === 'generate_single') {
    const samples = new Float32Array(msg.sampleCount);
    for (let i = 0; i < msg.sampleCount; i++) {
      samples[i] = sampleLeadAtTime(msg.startTimeSec + i * dt, msg.lead, msg.params);
    }
    const response: WorkerSingleResponse = {
      type: 'single_chunk',
      requestId: msg.requestId,
      startTimeSec: msg.startTimeSec,
      samples,
    };
    self.postMessage(response, { transfer: [samples.buffer] });
  } else if (msg.type === 'generate_twelve') {
    const buffers = generateTwelveLeadChunk(
      msg.params,
      msg.startTimeSec,
      msg.sampleCount,
      msg.samplingRateHz
    );
    const transferList = Object.values(buffers).map((arr) => arr.buffer);
    const response: WorkerTwelveResponse = {
      type: 'twelve_chunk',
      requestId: msg.requestId,
      startTimeSec: msg.startTimeSec,
      buffers,
    };
    self.postMessage(response, { transfer: transferList });
  }
};

import { type Stage } from '../../lib/model';

export const flow: Stage[][] = [
  ['receive', 'qc', 'put', 'received'],
  ['pick', 'pack', 'ship', 'sent'],
];

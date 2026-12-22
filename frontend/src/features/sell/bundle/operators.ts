// The two Mobile Money operators: the real logos (frontend/assets) on their own background colour.
export type Operator = 'mtn' | 'orange';

export const OPERATORS: { key: Operator; name: string; logo: number; ground: string }[] = [
  { key: 'mtn', name: 'MTN MoMo', logo: require('../../../../assets/mtnmomo.jpeg'), ground: '#FFCB03' },
  {
    key: 'orange',
    name: 'Orange Money',
    logo: require('../../../../assets/orangeOm.jpeg'),
    ground: '#020202',
  },
];

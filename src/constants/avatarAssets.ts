import { ImageSourcePropType } from 'react-native';
import { AVATAR_IDS, DEFAULT_AVATAR_ID } from './avatarRegistry';

import avatar_01 from '@/assets/avatars/0fb861b3cd20dcf8e4eb3b1005a84c51.jpg';
import avatar_02 from '@/assets/avatars/13004c8d730aa7fd64c5242f05148eb4.jpg';
import avatar_03 from '@/assets/avatars/17e3ec6920e5b80d8e1cc1afdf473b75.jpg';
import avatar_04 from '@/assets/avatars/261ea0d0459db32377984c694383cf90.jpg';
import avatar_05 from '@/assets/avatars/29eed2b85b58979c69950f5e52d6abbd.jpg';
import avatar_06 from '@/assets/avatars/3502af8dc82b6e0a4ac6a9cfaf08a474.jpg';
import avatar_07 from '@/assets/avatars/3ff7241544410d8094de31fe73f472be.jpg';
import avatar_08 from '@/assets/avatars/45b65e4d02a8725a642cc4569680a60a.jpg';
import avatar_09 from '@/assets/avatars/4960348d198f4bd4bc80f718d0718101.jpg';
import avatar_10 from '@/assets/avatars/4cb70e08bc2b54907b26d55a3796a62b.jpg';
import avatar_11 from '@/assets/avatars/5edc6640debeb2a6b64f424bb3f7b765.jpg';
import avatar_12 from '@/assets/avatars/60561d677428966b7ec04bd6f03e31fa.jpg';
import avatar_13 from '@/assets/avatars/6790819b1ec9578f8e61fd6eb4e68b8e.jpg';
import avatar_14 from '@/assets/avatars/68bf5c8ad3cd6eb47985fa42acfbf454.jpg';
import avatar_15 from '@/assets/avatars/7b39521a51244c9d2d7cd197c9f48aaa.jpg';
import avatar_16 from '@/assets/avatars/7fac28dbf0f337e032ec5ab2e9f27fa3.jpg';
import avatar_17 from '@/assets/avatars/813ae04b719b034c5e582bf84f0532ab.jpg';
import avatar_18 from '@/assets/avatars/8210edf80955a87b18ef1975a3287584.jpg';
import avatar_19 from '@/assets/avatars/95b817faf234068533cdd0958b2545de.jpg';
import avatar_20 from '@/assets/avatars/9bad06e7a86372fff73aeb7dba8bc238.jpg';
import avatar_21 from '@/assets/avatars/ac30c1c4c6c2d59573cbc0007236fccf.jpg';
import avatar_22 from '@/assets/avatars/aebccfeaccdfb82400e652829b6487e4.jpg';
import avatar_23 from '@/assets/avatars/b2643c4829d43a18540e8c0dec33a059.jpg';
import avatar_24 from '@/assets/avatars/b9ac3c85e062ce725b314e7513967415.jpg';
import avatar_25 from '@/assets/avatars/bf777acbcf0b80b36381b2d5cd2a5b91.jpg';
import avatar_26 from '@/assets/avatars/c0499b44127cb8df90ae6be583db7a8b.jpg';
import avatar_27 from '@/assets/avatars/c7c1198beecd547225f21d6e8a6e82d5.jpg';
import avatar_28 from '@/assets/avatars/c867eba45ebbcaaf7e324a70fe9ee4f6.jpg';
import avatar_29 from '@/assets/avatars/ChatGPT Image Aug 16, 2026, 08_27_18 AM.png';
import avatar_30 from '@/assets/avatars/d07b29c2fa83fd4814dd9c5cf67b0a2e.jpg';
import avatar_31 from '@/assets/avatars/db2357d801623e3b3ccc457696c3030b.jpg';
import avatar_32 from '@/assets/avatars/dcdbebb135472fcde91d3d6ba2ae8e1b.jpg';
import avatar_33 from '@/assets/avatars/download (10).png';
import avatar_34 from '@/assets/avatars/download (11).png';
import avatar_35 from '@/assets/avatars/download (5).png';
import avatar_36 from '@/assets/avatars/download (6).png';
import avatar_37 from '@/assets/avatars/download (7).png';
import avatar_38 from '@/assets/avatars/download (8).png';
import avatar_39 from '@/assets/avatars/download (9).png';
import avatar_40 from '@/assets/avatars/e031e1f28fee34a2463a8b3d9ab41423.jpg';
import avatar_41 from '@/assets/avatars/e7cfb81940ba389b9962dfb633c8067f.jpg';
import avatar_42 from '@/assets/avatars/f8fcb7ec4b65e493fd35bd78bba9c084.jpg';
import avatar_43 from '@/assets/avatars/fe9d535bfe70310a17017ccf1df218aa.jpg';

const avatarAssets: Record<string, ImageSourcePropType> = {
  avatar_01,
  avatar_02,
  avatar_03,
  avatar_04,
  avatar_05,
  avatar_06,
  avatar_07,
  avatar_08,
  avatar_09,
  avatar_10,
  avatar_11,
  avatar_12,
  avatar_13,
  avatar_14,
  avatar_15,
  avatar_16,
  avatar_17,
  avatar_18,
  avatar_19,
  avatar_20,
  avatar_21,
  avatar_22,
  avatar_23,
  avatar_24,
  avatar_25,
  avatar_26,
  avatar_27,
  avatar_28,
  avatar_29,
  avatar_30,
  avatar_31,
  avatar_32,
  avatar_33,
  avatar_34,
  avatar_35,
  avatar_36,
  avatar_37,
  avatar_38,
  avatar_39,
  avatar_40,
  avatar_41,
  avatar_42,
  avatar_43,
};

export function getAvatarSource(avatarId: string | null | undefined): ImageSourcePropType {
  if (avatarId && avatarAssets[avatarId]) {
    const src = avatarAssets[avatarId];
    if (typeof src === 'object' && src !== null && 'default' in src) {
      return { uri: (src as any).default };
    }
    return src;
  }
  return avatarAssets[DEFAULT_AVATAR_ID];
}

export function isValidAvatarId(avatarId: string | null | undefined): boolean {
  if (!avatarId) return false;
  return AVATAR_IDS.includes(avatarId as any);
}

export { AVATAR_IDS, DEFAULT_AVATAR_ID };

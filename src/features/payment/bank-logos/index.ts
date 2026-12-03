// Logo ngân hàng (PMS-WEB-03): chép từng byte từ bộ chọn ngân hàng của PMS (`hotel/src/main/resources/static/images/banks/`),
// nguồn và hạn chế ghi ở `SOURCES.txt` cạnh đây và ở `docs/specs/PMS-WEB-03-VIETQR/03-bank-logo.md`. Khóa là mã danh mục ổn
// định (`recipient.bankCode` của hợp đồng; trùng tên tệp của PMS), KHÔNG phải tên hiển thị. Ảnh đi cùng bản build (import tĩnh),
// không tải từ mạng lúc chạy. Mã lạ hoặc vắng: không có logo, bên hiển thị dùng biểu tượng chung.

import type { StaticImageData } from 'next/image'
import ABB from './ABB.png'
import ACB from './ACB.png'
import BAB from './BAB.png'
import BIDV from './BIDV.png'
import BVB from './BVB.png'
import CAKE from './CAKE.png'
import CBB from './CBB.png'
import CIMB from './CIMB.png'
import COOPBANK from './COOPBANK.png'
import EIB from './EIB.png'
import HDB from './HDB.png'
import ICB from './ICB.png'
import IVB from './IVB.png'
import KBANK from './KBANK.png'
import KBHCM from './KBHCM.png'
import KBHN from './KBHN.png'
import KLB from './KLB.png'
import LPB from './LPB.png'
import MB from './MB.png'
import MBV from './MBV.png'
import MOMO from './MOMO.png'
import MSB from './MSB.png'
import MVAS from './MVAS.png'
import NAB from './NAB.png'
import NCB from './NCB.png'
import OCB from './OCB.png'
import PGB from './PGB.png'
import PVCB from './PVCB.png'
import PVDB from './PVDB.png'
import SCB from './SCB.png'
import SEAB from './SEAB.png'
import SGICB from './SGICB.png'
import SHB from './SHB.png'
import SHBVN from './SHBVN.png'
import STB from './STB.png'
import TCB from './TCB.png'
import TIMO from './TIMO.png'
import TPB from './TPB.png'
import UBANK from './UBANK.png'
import VAB from './VAB.png'
import VBA from './VBA.png'
import VCB from './VCB.png'
import VCCB from './VCCB.png'
import VIB from './VIB.png'
import VIETBANK from './VIETBANK.png'
import VPB from './VPB.png'
import WVN from './WVN.png'
import ZALOPAY from './ZALOPAY.png'
import generic from './generic.svg'

const LOGOS: Readonly<Record<string, StaticImageData>> = {
  ABB,
  ACB,
  BAB,
  BIDV,
  BVB,
  CAKE,
  CBB,
  CIMB,
  COOPBANK,
  EIB,
  HDB,
  ICB,
  IVB,
  KBANK,
  KBHCM,
  KBHN,
  KLB,
  LPB,
  MB,
  MBV,
  MOMO,
  MSB,
  MVAS,
  NAB,
  NCB,
  OCB,
  PGB,
  PVCB,
  PVDB,
  SCB,
  SEAB,
  SGICB,
  SHB,
  SHBVN,
  STB,
  TCB,
  TIMO,
  TPB,
  UBANK,
  VAB,
  VBA,
  VCB,
  VCCB,
  VIB,
  VIETBANK,
  VPB,
  WVN,
  ZALOPAY,
}

/** Biểu tượng ngân hàng chung của dự án (cùng tệp với PMS), dùng khi không nhận ra ngân hàng. */
export const GENERIC_BANK_ICON: StaticImageData = generic

/** Mã danh mục có logo (để test đối chiếu với thư mục). */
export const BANK_LOGO_CODES: readonly string[] = Object.keys(LOGOS)

/** Logo theo mã danh mục; chỉ tra bảng có sẵn, không dựng đường dẫn từ dữ liệu nhận được. */
export function bankLogo(code: string | undefined): StaticImageData | undefined {
  return code !== undefined && Object.hasOwn(LOGOS, code) ? LOGOS[code] : undefined
}

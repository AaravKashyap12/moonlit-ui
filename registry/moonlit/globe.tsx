"use client";

import { Moon, Sun } from "lucide-react";
import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { HandClock } from "./hand-clock";
import { keepGl, type KeptGl } from "./kept-gl";
import "./moonlit.css";
import "./globe.css";

/*
 * Globe: the world as it is lit at this minute.
 *
 * The land is engraved: rings of latitude, thick over land and hair-fine over sea, so it turns like a
 * thing with a surface. The light on it is the real one. Where the sun stands is worked out from the
 * date and the time, so the day is where it is day, the poles have their long summer and winter, and on
 * the dark side the cities are lit.
 *
 * Move the time and the night crosses the places you have marked, with their own clocks, and a line of
 * words says how many are awake. That is the use of it: a team, a set of customers, a fleet of servers.
 *
 * Turn it by hand and it runs on a little. Press a place and it comes round to you. One WebGL canvas,
 * drawn only when something changes. The coastline is Natural Earth's, which is in the public domain,
 * traced onto a grid of three quarters of a degree and packed into a few thousand letters below.
 */

/** 09:30 where the day has twenty-four hours, and 9:30 am where it has twice twelve. */
const hourIn = (locale?: string) => (new Intl.DateTimeFormat(locale, { hour: "numeric" }).resolvedOptions().hourCycle?.startsWith("h2") ? "2-digit" : "numeric");

export type GlobePlace = {
  id?: string;
  name: string;
  /** Degrees north, and east. South and west are below zero. */
  lat: number;
  lon: number;
  /** "Europe/Lisbon". Gives the place its clock. */
  timeZone?: string;
};
export type GlobeHandle = { turnTo: (place: { lat: number; lon: number }) => void };
export type GlobeProps = Omit<React.ComponentProps<"section">, "ref"> & {
  ref?: React.Ref<GlobeHandle>;
  /** What it shows: "Where we are". */
  label: string;
  places?: readonly GlobePlace[];
  /** Lines between places, by their position in the list. */
  links?: readonly (readonly [from: number, to: number])[];
  /** What faces you to begin with. */
  defaultView?: { lat: number; lon: number };
  /** The moment to light it for. The present, and it keeps up, when left out. */
  at?: Date | string | number;
  /** The slider that moves the time, and the words beside it. */
  time?: boolean;
  /** Hours people are taken to be awake, or at work: from, and until. */
  hours?: readonly [from: number, until: number];
  /** What someone is in those hours: "awake", "at work". */
  state?: string;
  locale?: string;
  onPlaceChange?: (index: number | null) => void;
};

const useIsoLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const RAD = Math.PI / 180;
const wrap = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;
const TILT = 72;

/** Land and sea by turns, along each ring from the top, in three quarters of a degree. Natural Earth, 1:50m, public domain. */
const LAND = "________________________________________________________________BBBF______kRBDZd______PBBiEGBCBjCC______LhF_D_dB____XICCBYC_F_VCBCGECCpH___hMBUI9BBtCCL_XL___SDMLBNJ_CpM_kHCE___DDIFCEEFCQD_GtCBGBD_oH___AEGBMBGBDNK_EuFEE_qD__1GaEGPK_GuC_CErI__wEEFDDFCBGGEcFF3_sKjDCVhCCB__JPHECDCQd0BB_lHjhgKCD__EEWBECBLfy_lGjj__mLVEDGFCnw_kFlBBdCCBBkD_9OIEGECGDEBMct_lESCM1EI__PIBNBEEHCCFFBIBFas_lESFDBCDC_BOJCB_zIBUFFBEEZUu_iHP_UDCCVr__WPtQBoMeGLJB_0zWCBUCNVGGIKBORq8MlCJIB_0xhEVFTEECFHFHMSCCj4WUBPGEGB__BDLD____JbUCFCBKCFDDB__P____DiFCFfDDB__R____AkECDgD__b___5bDFDBCiBBB__TBK___4MENI___EDI_rBGESRQWOgOEPC___Ba_iDHLKSPZIiPDRC__-PBJ_hHBRFBESNdBkPE___UV_iLCREWL_CPE___WU_iRBCIHBWK_AQF___ACOa_hVKdI_BQG__2ECDMcBBRBFD_FWLgE_BRFGD__rJHDCkMCCO8WLGC_dSJBC__kBGIEuLV6VODE_cGCJH__gYE1ECBV6VU_NCOCEHK__eXF1DCCXCB3VU_LFQBCGCBECB__cXIyDe-QU_LFODDFG__eYKuEi_AMW_LEODBEJ__dYJvBnBB_CFa_FDBFNDBBM__baJ_b_BEd_CEDENCCCD__jaGrBtBC_CEe-FEEK__0CBRF_g_BDf9FCIE__4BCRE_i_ADf8FDIE__7RD_k_ABdBC_GHC__6BCSB_k_dDB_GDF__7CD_4_REBHC_N__8CD_5DB_KCDCBFG_H___ACC_8_RHI_C___ECB_9_QIJ_D___BDB_-_QOB_F1BRB_1EC_9_TBC_PrCEEOG_y__F_U_RTBWEECNG_zGB_-_MCE_TTDTGBENE_0HC_8_KFC_VNCEEROLF_yIF_5_J_TQDCFEFORJG_vIH_5_J_TQIBCEGMSJG_pMCCB_8_J_TQNFEMFFHKH_mOB__A_G_WNKCGEDLBcG_mOC_-_E_YMLCHCEEFfE_bCJQC__A_D_YMLCICEEEfF_ZDBEDRC__A_C_ZMVBGEEdH_WKEPD__B-_bLSEHEEdH_YIFND__D9_bCBHOCECJCGeF_cGELE__E9_eBINZCCCD_yIEJG__E9_eBGQh_xJEGJ__F7_eYcCD_wJDFJ__K3_gXh_yPH__P0_fag_zMDBB__Ux_gfJDQ_zNC__Ww_giGGN_1MB__YCCr_gkELC_7__lCCr_gmB__K__mCCZBBBDID_g_OD_h__mCBXRC_e_QE_f__oCCTTD_c-BSD_f__nDDRUD_a_ACTE_c__qCDQVC_a_ADTFCC_V__sCCQVC_Y_DDSBBH_V__sCDP_v_ECUECGCG_H__uCDO_v_EDTDEO_FDB__tBEM_u_FEbN_CEC__zLSG_V_HEbN_AFC__zLRBDF_T_IDcMdBd___AKLDLD_Q_JDbODBTHVCC___CMIFND_P_JDZTTHTEB_-B_DMIEOBBBDBBB_J_JEXUSKQFC_9B_EMHEUF_H_JFWUQMQED___FMBINCDBBGCB_D_KEVVPOPECOC__4R_h_LESXOPQSD__6P_h_LFPaMQRRD__8EBI_h_LFNcKSCCOQD___EM_b_MEMdJXPPC___GM_Z_PCJhIXQPB___IK_a_PCGjIYPPBBC___JG_a_QBDnHYCBMPBCB___KFPB_K_RqHYCDKPBEB___JDPCBB_J_QJBhFZCEJRBCB___KDLJ_I_PEGhGYCFGTCBB___KDKFBM_B_YiEZBICWC___NCDDDFBO_A_XiDCBXCHCZB___MFBCBW-_WjCCCXCfBBC___OCDZ-_VnDXCdG___Sa-_ToDYBfE___Ta-_SpCYDTCJC___Ug6NH6-BGDRE___eh6EFBJ5_AEDEPF___ej_R0_BDDEOF___fj_Sy_DECDNG___ek_Sx_FEBDLI___dm_Rv_IFBCJJ___cn_Ru_KFINDBEBDB___No_Rt_LGHMDBDCEB___Nq_Ot_NFILTB___Gv_Ks_PFHKDCBCLE___Ex_Ir_QGBBFIEDODEC__-y_Hp_SHFIEEOCCH__73_Dn_UFIBBEEEFCBDDO__35_Dm_VESCBCQN__17_Ck_XDSCCBSMIB__r9_Ak_YCrLDE__s9_Bj_aEiBFMKB__o8_Ak_aJiL__08_Ak_eHfICD__06_Cj_lBBEBCFCSEED__z6_Bk_rBFCdDOB__k4_Dj_sBEBfD__y3_Ek_____I1_Fk_5BCBLC__81_FkLB_tIHC__9y_GlLC_sIHC__9y_GlKD_nBDIID__9x_FmJE_lECIIE__9w_FmIF_kQHFcB__gv_FlHG_lRFG___Bs_FkHH_iBBUDG___Cr_FiJH_igqB__Wp_GhKH_ig___Cp_HfLH_hi___Bp_HeMG_gl___Ao_JdMG_crUB__on_KdLH_atVB__nn_LcLG_Zw__8m_McLG_Zx__7i_QcLG_Yz__6f_TcLF_Z0__5e_VZOD_b0__4d_WY_t0__4d_WY_s1__3e_WY_t0__3e_XW_u1__2d_ZV_v0__2d_aT_wz__2d_bS_xz__2b_eQ_zy__3a_eP_0SEc__3Z_fO_1NMY__3a_fN_2LPDBS__4Z_hFCB_5HUCBT__4TCC___nDZBBQ__4V____JQeC__YV____KOgB__XW____KOhC__VV____MLjF__SU____QCCClF__SP_____AE__UP_____BD__TQ____YBkBCC__VL____cFfD__XBBM____bDfE__XBBL____cDeE__ZL____8F__ZM____6F__bK____7G__aK____8F__cK_______dL_______aM_______bL__4B____jK_______dI_______gHNB_______SH_______hH_______gEBD_______hHoB______5D___________________________________________________________________________________________kE_______fE_______iD_______iDBB__YI7IFGOBFL___PG__ZNjvBf___KC__UiO_a___FF__DBJnL_jDB__0DCI__BDGnK_v__pBEEBI_lBDBUxG_2__oBEEBI_JCEBGeD4D__D__eJBI_D_sE__G_5FfFCJ_C_rC__J_0CBFGBBFJCFCGN7_vB__K_XCCDZ38___0_VBECFDBIDCN06___2_L_n8___0_DBC_r1____B_F_e8____H0LB_m0____MEBx_pmHL____RoFI_iOFXJK____LzBP_hNBGCLLV___-_D_lFBKEIIR____J6_5g____T8_3PKE____XiBV_9G____wg_______OZ____s___IC____________________________________________________2";
/** The brightest places at night: degrees north, degrees east, and how bright. */
const LIGHTS = [
  40.7,-74,9, 42.3,-71,5, 38.9,-77,6, 39.9,-75.2,6, 41.8,-87.6,8, 43.6,-79.4,6, 45.5,-73.6,4, 42.3,-83,5, 33.7,-84.4,6, 25.8,-80.2,6, 28,-82,5, 29.8,-95.4,7, 32.8,-96.8,7, 39.7,-105,4, 33.4,-112,5, 34,-118.2,9, 37.7,-122.3,7, 47.6,-122.3,5, 49.2,-123,3, 44.9,-93.2,4, 38.6,-90.2,4, 36.1,-115.1,4, 40.7,-111.9,3, 53.5,-113.5,2, 51,-114,2, 35.2,-80.8,4, 36.1,-86.8,3,
  19.4,-99.1,9, 25.7,-100.3,5, 20.7,-103.3,5, 14.6,-90.5,3, 23.1,-82.4,3, 18.5,-69.9,3, 10.5,-66.9,4, 4.6,-74.1,5, 6.2,-75.6,3, -0.2,-78.5,3, -12,-77,5, -23.5,-46.6,9, -22.9,-43.2,7, -19.9,-43.9,4, -15.8,-47.9,4, -8,-34.9,4, -12.9,-38.5,4, -3.7,-38.5,3, -25.4,-49.3,4, -30,-51.2,4, -34.6,-58.4,8, -34.9,-56.2,3, -33.4,-70.6,5, -31.4,-64.2,3, -25.3,-57.6,3, -17.8,-63.2,2, -3.1,-60,2,
  51.5,-0.1,8, 53.5,-2.3,6, 55.9,-4,4, 53.3,-6.3,3, 48.9,2.3,8, 45.8,4.8,4, 43.3,5.4,4, 50.8,4.4,6, 52.2,4.9,6, 51.4,7,7, 50.1,8.7,5, 48.1,11.6,5, 52.5,13.4,5, 53.6,10,4, 47.4,8.5,4, 45.5,9.2,7, 41.9,12.5,5, 40.8,14.3,5, 40.4,-3.7,6, 41.4,2.2,5, 38.7,-9.1,4, 41.2,-8.6,3, 37.4,-6,3, 48.2,16.4,4, 50.1,14.4,4, 47.5,19,4, 52.2,21,4, 50.3,19,4, 44.4,26.1,4, 42.7,23.3,3, 38,23.7,4, 41,29,7, 39.9,32.9,4, 55.7,12.6,4, 59.3,18.1,4, 59.9,10.8,3, 60.2,24.9,3, 50.4,30.5,4, 53.9,27.6,3, 55.8,37.6,8, 59.9,30.3,5, 56.8,60.6,3, 55,82.9,3, 55.8,49.1,3, 53.2,50.1,3, 47.2,39.7,3, 43.1,131.9,2,
  30,31.2,8, 31.2,29.9,4, 36.8,10.2,3, 36.8,3.1,4, 33.6,-7.6,4, 6.5,3.4,7, 9.1,7.4,3, 5.6,-0.2,4, 5.3,-4,3, 14.7,-17.4,2, 9,38.7,2, -1.3,36.8,4, -6.8,39.3,3, -4.3,15.3,3, -8.8,13.2,3, -26.2,28,7, -33.9,18.4,4, -29.9,31,4, -17.8,31,2, 15.6,32.5,3, 32.1,34.8,5, 33.9,35.5,3, 33.3,44.4,4, 29.4,48,4, 24.7,46.7,5, 21.5,39.2,4, 25.2,55.3,6, 25.3,51.5,4, 35.7,51.4,6, 41.3,69.2,3, 43.2,76.9,2, 24.9,67,6, 31.5,74.3,6, 33.6,73,4, 28.6,77.2,9, 19.1,72.9,8, 23,72.6,5, 13,77.6,6, 17.4,78.5,5, 13.1,80.3,5, 22.6,88.4,7, 23.8,90.4,6, 26.8,80.9,4, 6.9,79.9,3, 16.8,96.2,2, 13.8,100.5,7, 10.8,106.7,5, 21,105.8,4, 3.1,101.7,5, 1.3,103.8,6, -6.2,106.8,8, -7.3,112.7,5, 14.6,121,7, 22.3,114.2,7, 23.1,113.3,8, 25,121.5,6, 22.6,120.3,4, 31.2,121.5,9, 30.3,120.2,5, 32.1,118.8,5, 30.6,114.3,5, 29.6,106.5,5, 30.7,104.1,5, 34.3,108.9,4, 39.9,116.4,8, 39.1,117.2,5, 36.1,120.4,4, 41.8,123.4,4, 45.8,126.5,3, 37.6,127,9, 35.2,129,5, 35.7,139.7,9, 34.7,135.5,8, 35.2,136.9,6, 33.6,130.4,4, 43.1,141.3,3, 38.3,140.9,2, 47.9,106.9,1,
  -33.9,151.2,5, -37.8,145,5, -27.5,153,4, -31.95,115.9,3, -34.9,138.6,3, -36.9,174.8,3, -43.5,172.6,1, 21.3,-157.9,2, 61.2,-149.9,1, 64.1,-21.9,1,
];

/** Where the sun is overhead, in degrees, to within a fraction of one. */
export function sunAt(when: Date): { lat: number; lon: number } {
  const start = Date.UTC(when.getUTCFullYear(), 0, 0);
  const day = (when.getTime() - start) / 864e5;
  const b = (360 / 365.24) * (day - 81) * RAD;
  const lat = Math.asin(Math.sin(23.44 * RAD) * Math.sin(b)) / RAD;
  const late = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b); // minutes the sun is ahead of the clock
  const hours = when.getUTCHours() + when.getUTCMinutes() / 60 + when.getUTCSeconds() / 3600;
  return { lat, lon: wrap((12 - hours - late / 60) * 15) };
}
const vec = (lat: number, lon: number): [number, number, number] => [Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD), Math.cos(lat * RAD) * Math.cos(lon * RAD)];

/* ------------------------------------------------------------------ the sphere */

const VERTEX = `attribute vec2 p; varying vec2 q; void main() { q = p; gl_Position = vec4(p, 0., 1.); }`;
const FRAGMENT = `
#extension GL_OES_standard_derivatives : enable
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 q; uniform float reach, px; uniform vec2 view; uniform vec3 sun; uniform sampler2D world; uniform float rings;
void main() {
  vec2 p = q * reach; float r2 = dot(p, p); float r = sqrt(r2);
  float disc = smoothstep(1. + px, 1. - px, r);
  // a thin sky round it, on the side the sun is
  vec3 rim3 = vec3(p / max(r, .001), 0.);
  float cv = cos(view.x), sv = sin(view.x), cl = cos(view.y), sl = sin(view.y);
  vec3 sl3 = vec3(cl * sun.x - sl * sun.z, sun.y, sl * sun.x + cl * sun.z);              // the sun, as we stand
  vec3 sunv = vec3(sl3.x, cv * sl3.y - sv * sl3.z, sv * sl3.y + cv * sl3.z);
  float air = exp(-max(0., r - 1.) * 120.) * step(1., r) * (.08 + .34 * smoothstep(-.35, .7, dot(rim3, sunv)));   // a line of it: any wider and the globe is a lamp
  if (r > 1. + px) { gl_FragColor = vec4(vec3(.36, .58, 1.) * air, air); return; }
  vec3 n = vec3(p, sqrt(max(0., 1. - r2)));
  float light = dot(n, sunv);
  vec3 a = vec3(n.x, cv * n.y + sv * n.z, -sv * n.y + cv * n.z);                         // undo the tilt, then the turn
  vec3 g = vec3(cl * a.x + sl * a.z, a.y, -sl * a.x + cl * a.z);
  float lat = asin(clamp(g.y, -1., 1.)), lon = atan(g.x, g.z);
  vec2 uv = vec2(lon / 6.2831853 + .5, .5 - lat / 3.1415927);
  vec2 there = texture2D(world, uv).rg;
  float land = smoothstep(.36, .62, there.r);
  float shore = smoothstep(.10, .5, there.r) * (1. - land);

  float day = smoothstep(-.10, .22, light), dusk = exp(-pow((light - .02) / .105, 2.));
  float round = pow(n.z, .55);
  vec3 sea = mix(vec3(.030, .055, .165), mix(vec3(.085, .250, .800), vec3(.190, .440, .985), smoothstep(.1, 1., light)), day);
  sea = mix(sea, vec3(.330, .210, .520), dusk * .55) * mix(.52, 1., round);
  vec3 chalk = mix(vec3(.43, .52, .80), vec3(1.), day); chalk = mix(chalk, vec3(1., .80, .76), dusk * .65);

  // the rings: as thick as there is land, thinner in the dark
  float at = lat / 3.1415927 * rings + .035 * sin(lon * 34.) + .03 * sin(lon * 83. + lat * 9.);
  float tone = mix(mix(.075, .15, day), mix(.34, .74, day) + .10 * max(0., light), land) + shore * .10;
  float d = fwidth(lat / 3.1415927 * rings) * 1.3;
  float f = abs(fract(at) - .5) * 2.;
  float line = mix(smoothstep(-d, d, tone - f), tone, smoothstep(.55, 1.25, d));         // too fine to draw, so an even tint
  vec3 c = mix(sea, chalk * mix(.62, 1., round), line * mix(.80, .96, day));

  // cities, after dark
  float lit = there.g * smoothstep(.06, -.10, light);
  c += vec3(1., .74, .30) * pow(lit, 1.15) * 1.35 * mix(.5, 1., line);
  c += vec3(1., .60, .22) * lit * .24;
  // a soft place where the sun shines back from the water
  vec3 h = normalize(sunv + vec3(0., 0., 1.)); c += vec3(1., .97, .90) * pow(max(0., dot(n, h)), 46.) * .34 * day * (1. - land);
  c += vec3(.32, .52, 1.) * pow(1. - n.z, 3.2) * (.08 + .42 * smoothstep(-.3, .6, light));
  gl_FragColor = vec4(c, 1.) * disc + vec4(vec3(.36, .58, 1.) * air, air) * (1. - disc);
}`;

/** The coast in one channel, and the light of cities in the other. */
function world() {
  const [w, h] = [480, 240];
  const data = new Uint8Array(w * h * 4);
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  const value = new Uint8Array(128);
  for (let i = 0; i < 64; i++) value[letters.charCodeAt(i)] = i;
  let i = 0;
  let land = 0;
  let run = 0;
  for (let k = 0; k < LAND.length; k++) {
    const v = value[LAND.charCodeAt(k)];
    run += v;
    if (v === 63) continue;
    if (land) for (let j = i; j < i + run && j < w * h; j++) data[j * 4] = 255;
    i += run;
    run = 0;
    land ^= 1;
  }
  for (let k = 0; k < LIGHTS.length; k += 3) {
    const [lat, lon, big] = [LIGHTS[k], LIGHTS[k + 1], LIGHTS[k + 2]];
    const x = ((lon + 180) / 360) * w - 0.5;
    const y = ((90 - lat) / 180) * h - 0.5;
    const wide = 1 / Math.max(0.2, Math.cos(lat * RAD));
    const size = 0.42 + big * 0.075;
    for (let yy = Math.floor(y - 3); yy <= y + 4; yy++)
      for (let xx = Math.floor(x - 3 * wide); xx <= x + 4 * wide; xx++) {
        const d2 = ((xx - x) / wide) ** 2 + (yy - y) ** 2;
        const at = (clamp(yy, 0, h - 1) * w + ((xx + w) % w)) * 4 + 1;
        data[at] = Math.min(255, data[at] + 255 * Math.min(1, 0.36 + big * 0.075) * Math.exp(-d2 / (2 * size * size)));
      }
  }
  for (let j = 3; j < data.length; j += 4) data[j] = 255;
  return { w, h, data };
}

class Sphere {
  private u: Record<string, WebGLUniformLocation | null> = {};
  private gl: WebGLRenderingContext;
  constructor(gl: WebGLRenderingContext) {
    this.gl = gl;
    if (!gl.getExtension("OES_standard_derivatives")) throw new Error("no WebGL");
    const program = gl.createProgram()!;
    for (const [kind, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
      const s = gl.createShader(kind)!;
      gl.shaderSource(s, text);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
      gl.attachShader(program, s);
    }
    gl.linkProgram(program);
    gl.useProgram(program);
    for (const n of ["reach", "px", "view", "sun", "rings"]) this.u[n] = gl.getUniformLocation(program, n);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    const { w, h, data } = world();
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    // WebGL 1 repeats only pictures whose sides are powers of two; the join is in mid-Pacific, and doesn't show
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  }
  draw(lat: number, lon: number, sun: [number, number, number], reach: number, page: number) {
    const { gl, u } = this;
    const { canvas } = gl;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform1f(u.reach, reach);
    gl.uniform1f(u.px, (2 * reach) / canvas.width);
    gl.uniform2f(u.view, lat * RAD, lon * RAD);
    gl.uniform3f(u.sun, ...sun);
    // a ring to about every five pixels of the page
    gl.uniform1f(u.rings, clamp(Math.round(page / reach / 2 / 3.3), 34, 92));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
/** Half the canvas, in globes: a little room for the sky, and for lines that rise off it. */
const REACH = 1.09;

export function Globe({ ref, label, places = [], links = [], defaultView, at, time = true, hours = [8, 22], state = "awake", locale, onPlaceChange, className, ...props }: GlobeProps) {
  const [now, setNow] = useState<number | null>(at === undefined ? null : +new Date(at));
  const [move, setMove] = useState(0); // minutes from now
  const [chosen, setChosen] = useState<number | null>(null);
  const [plain, setPlain] = useState(false);
  const view = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const lines = useRef<HTMLCanvasElement>(null);
  const tags = useRef<(HTMLButtonElement | null)[]>([]);
  const start = defaultView ?? (places.length ? { lat: places.reduce((s, p) => s + p.lat, 0) / places.length * 0.7, lon: places[0].lon } : { lat: 24, lon: 10 });
  const m = useRef({ lat: clamp(start.lat, -TILT, TILT), lon: start.lon, vLat: 0, vLon: 0, to: null as { lat: number; lon: number } | null, sun: [0, 0, 1] as [number, number, number], raf: 0, last: 0, sphere: null as KeptGl<Sphere> | null, size: 0, calm: false, met: false, places, links, chosen });
  Object.assign(m.current, { places, links, chosen });
  const hold = useRef<{ id: number; x: number; y: number; clock: HandClock; moved: number } | null>(null);

  /* the clock: set after the page is alive, so a server and a browser never disagree about the time */
  useEffect(() => {
    if (at !== undefined) return setNow(+new Date(at));
    const tick = () => setNow(Date.now());
    tick();
    const t = setInterval(() => !document.hidden && tick(), 30000);
    return () => clearInterval(t);
  }, [at]);
  const shown = now === null ? null : now + move * 6e4;

  const place = useCallback(() => {
    const s = m.current;
    if (!s.size) return;
    s.sphere?.made?.draw(s.lat, s.lon, s.sun, REACH, s.size);
    const R = s.size / 2 / REACH;
    const [cv, sv] = [Math.cos(s.lat * RAD), Math.sin(s.lat * RAD)];
    /** A point on the ground, `up` globes above it: right, up and towards us. */
    const see = (v: [number, number, number], up = 0) => {
      const [cl, sl] = [Math.cos(s.lon * RAD), Math.sin(s.lon * RAD)];
      const x = cl * v[0] - sl * v[2];
      const z = sl * v[0] + cl * v[2];
      const k = 1 + up;
      return { x: x * k, y: (cv * v[1] - sv * z) * k, z: (sv * v[1] + cv * z) * k };
    };
    /* the lines between places, risen off the ground */
    const g = lines.current?.getContext("2d");
    if (g) {
      const d = lines.current!.width / s.size;
      g.setTransform(d, 0, 0, d, 0, 0);
      g.clearRect(0, 0, s.size, s.size);
      const style = getComputedStyle(view.current!);
      // white over the globe, and the live blue where a line rises clear of it onto the page
      const [over, clear] = ["--moon-globe-link", "--moon-globe-link-clear"].map((n) => style.getPropertyValue(n));
      // a line that rises past the edge of the globe is held inside the picture
      const squash = Math.min(1, ((s.size / 2 - 4) / R - 1) / 0.24);
      for (const [a, b] of s.links) {
        if (!s.places[a] || !s.places[b]) continue;
        const A = vec(s.places[a].lat, s.places[a].lon);
        const B = vec(s.places[b].lat, s.places[b].lon);
        const angle = Math.acos(clamp(A[0] * B[0] + A[1] * B[1] + A[2] * B[2], -1, 1));
        if (angle < 0.01) continue;
        const rise = Math.min(0.24, angle * 0.17);
        const on = s.chosen === null || s.chosen === a || s.chosen === b;
        g.lineWidth = on ? 1.8 : 1.1;
        g.lineCap = "butt";
        let was: { x: number; y: number } | null = null;
        const steps = 72;
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const [ka, kb] = [Math.sin((1 - t) * angle) / Math.sin(angle), Math.sin(t * angle) / Math.sin(angle)];
          const p = see([A[0] * ka + B[0] * kb, A[1] * ka + B[1] * kb, A[2] * ka + B[2] * kb], 0.004 + rise * 4 * t * (1 - t));
          const out = Math.hypot(p.x, p.y);
          const hidden = p.z < 0 && out < 1;
          const k = out > 1 ? (1 + (out - 1) * squash) / out : 1;
          const xy = { x: s.size / 2 + p.x * k * R, y: s.size / 2 - p.y * k * R };
          if (was && !hidden) {
            g.strokeStyle = out > 1.004 ? clear : over;
            g.globalAlpha = (on ? 1 : 0.42) * clamp(0.45 + p.z * 1.6, 0.18, 1);
            g.beginPath();
            g.moveTo(was.x, was.y);
            g.lineTo(xy.x, xy.y);
            g.stroke();
          }
          was = hidden ? null : xy;
        }
        g.globalAlpha = 1;
      }
    }
    /* the names: beside their dots, and out of each other's way */
    const taken: { l: number; t: number; r: number; b: number }[] = [];
    const order = s.places.map((_, i) => i).sort((a, b) => Number(b === s.chosen) - Number(a === s.chosen) || a - b);
    const spots = s.places.map((p) => see(vec(p.lat, p.lon)));
    for (const p of spots) if (p.z > 0.13) taken.push({ l: s.size / 2 + p.x * R - 6, r: s.size / 2 + p.x * R + 6, t: s.size / 2 - p.y * R - 6, b: s.size / 2 - p.y * R + 6 });
    for (const i of order) {
      const tag = tags.current[i];
      if (!tag) continue;
      const p = spots[i];
      const [x, y] = [s.size / 2 + p.x * R, s.size / 2 - p.y * R];
      const seen = p.z > 0.13 ? 1 : 0; // there or not: nobody can read a name that is half there
      tag.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      tag.style.opacity = String(seen);
      tag.toggleAttribute("data-away", seen === 0);
      const name = tag.lastElementChild as HTMLElement;
      const [w, h] = [name.offsetWidth, name.offsetHeight];
      const free = [
        { side: "right", l: x + 11, t: y - h / 2 },
        { side: "left", l: x - 11 - w, t: y - h / 2 },
        { side: "top", l: x - w / 2, t: y - 11 - h },
        { side: "bottom", l: x - w / 2, t: y + 11 },
      ].find((b) => b.l > -14 && b.l + w < s.size + 14 && taken.every((o) => b.l + w < o.l || b.l > o.r || b.t + h < o.t || b.t > o.b || (o.l === x - 6 && o.t === y - 6)));
      const side = free?.side ?? (i === s.chosen ? "right" : "none");
      if (tag.dataset.side !== side) tag.dataset.side = side;
      if (seen && free) taken.push({ l: free.l - 2, r: free.l + w + 2, t: free.t - 2, b: free.t + h + 2 });
    }
  }, []);

  const run = useCallback(() => {
    const s = m.current;
    if (s.raf) return;
    s.last = performance.now();
    const frame = (t: number) => {
      const dt = Math.min(0.04, (t - s.last) / 1000);
      s.last = t;
      let moving = !!hold.current;
      if (s.to) {
        const k = s.calm ? 1 : 1 - Math.exp(-dt * 4.6);
        const dl = wrap(s.to.lon - s.lon);
        s.lon += dl * k;
        s.lat += (s.to.lat - s.lat) * k;
        moving = Math.abs(dl) + Math.abs(s.to.lat - s.lat) > 0.03;
        if (!moving) {
          s.lon = s.to.lon;
          s.lat = s.to.lat;
          s.to = null;
        }
      } else if (!hold.current && Math.hypot(s.vLon, s.vLat) > 0.4) {
        s.lon += s.vLon * dt;
        s.lat = clamp(s.lat + s.vLat * dt, -TILT, TILT);
        const rub = Math.exp(-dt * 2.1);
        s.vLon *= rub;
        s.vLat *= rub;
        moving = true;
      }
      place();
      s.raf = moving ? requestAnimationFrame(frame) : 0;
    };
    s.raf = requestAnimationFrame(frame);
  }, [place]);

  const turnTo = useCallback(
    (p: { lat: number; lon: number }) => {
      const s = m.current;
      s.vLat = s.vLon = 0;
      s.to = { lat: clamp(p.lat * 0.82, -TILT, TILT), lon: p.lon };
      run();
    },
    [run],
  );
  useImperativeHandle(ref, () => ({ turnTo }), [turnTo]);

  useIsoLayout(() => {
    const s = m.current;
    const c = canvas.current!;
    const v = view.current!;
    s.calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    try {
      s.sphere = keepGl(c, { antialias: false, alpha: true, premultipliedAlpha: true }, (gl) => new Sphere(gl), place);
    } catch (e) {
      if (!/no WebGL/.test(String(e))) console.warn(e);
      setPlain(true);
    }
    const fit = () => {
      s.size = v.clientWidth;
      const d = Math.min(2, devicePixelRatio || 1);
      for (const k of [c, lines.current!]) k.width = k.height = Math.round(s.size * d);
      place();
    };
    fit();
    const size = new ResizeObserver(fit);
    size.observe(v);
    void document.fonts?.ready.then(place);
    // the first time it is seen it comes round to you, and stops
    let eye: IntersectionObserver | undefined;
    const home = { lat: clamp(start.lat, -TILT, TILT), lon: start.lon };
    if (!s.calm && !s.met) {
      // set, not moved: in development this is run twice
      s.lon = home.lon - 74;
      place();
      eye = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        eye!.disconnect();
        s.met = true;
        if (!hold.current && !s.to) {
          s.to = home;
          run();
        }
      }, { threshold: 0.3 });
      eye.observe(v);
    }
    return () => {
      size.disconnect();
      eye?.disconnect();
      cancelAnimationFrame(s.raf);
      s.raf = 0;
      s.sphere?.close();
      s.sphere = null;
    };
  }, [place, run]); // eslint-disable-line react-hooks/exhaustive-deps

  useIsoLayout(() => {
    if (shown === null) return;
    const s = sunAt(new Date(shown));
    m.current.sun = vec(s.lat, s.lon);
    if (!m.current.raf) place();
  }, [shown, place]);
  useIsoLayout(() => {
    if (!m.current.raf) place();
  }, [chosen, places, links, place]);

  const choose = (i: number | null) => {
    setChosen(i);
    onPlaceChange?.(i);
    if (i !== null) turnTo(places[i]);
  };

  /* ---- turned by hand */
  const down = (e: React.PointerEvent) => {
    if (e.button) return;
    hold.current = { id: e.pointerId, x: e.clientX, y: e.clientY, clock: new HandClock(e), moved: 0 };
    const s = m.current;
    s.to = null;
    s.vLat = s.vLon = 0;
  };
  const drag = (e: React.PointerEvent) => {
    const h = hold.current;
    const s = m.current;
    if (!h || h.id !== e.pointerId) return;
    const [dx, dy] = [e.clientX - h.x, e.clientY - h.y];
    h.moved += Math.hypot(dx, dy);
    if (h.moved < 4) return;
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.setPointerCapture(e.pointerId);
    // the ground stays under the finger, near the middle
    const per = 57.3 / (s.size / 2 / REACH);
    const by = -dx * per / Math.max(0.35, Math.cos(s.lat * RAD));
    const dt = Math.max(6, h.clock.since(e)) / 1000;
    const part = h.clock.weight(0.4);
    s.lon = wrap(s.lon + by);
    s.lat = clamp(s.lat + dy * per, -TILT, TILT);
    s.vLon += (by / dt - s.vLon) * part;
    s.vLat += ((dy * per) / dt - s.vLat) * part;
    Object.assign(h, { x: e.clientX, y: e.clientY });
    run();
  };
  const up = (e: React.PointerEvent) => {
    const h = hold.current;
    if (!h || h.id !== e.pointerId) return;
    hold.current = null;
    const s = m.current;
    if (h.clock.since(e) > 60 || s.calm) s.vLat = s.vLon = 0;
    s.vLon = clamp(s.vLon, -420, 420);
    s.vLat = clamp(s.vLat, -160, 160);
    if (h.moved < 4 && !(e.target as Element).closest("button")) choose(null);
    run();
  };
  const keys = (e: React.KeyboardEvent) => {
    const by = { ArrowLeft: [0, -15], ArrowRight: [0, 15], ArrowUp: [10, 0], ArrowDown: [-10, 0] }[e.key];
    if (!by) return;
    e.preventDefault();
    const s = m.current;
    const from = s.to ?? s;
    s.vLat = s.vLon = 0;
    s.to = { lat: clamp(from.lat + by[0], -TILT, TILT), lon: from.lon + by[1] };
    run();
  };

  /* ---- clocks */
  const clocks = useMemo(() => places.map((p) => (p.timeZone ? { say: new Intl.DateTimeFormat(locale, { hour: hourIn(locale), minute: "2-digit", timeZone: p.timeZone }), hour: new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: p.timeZone }) } : null)), [places, locale]);
  const there = clocks.map((c) => (c && shown !== null ? { text: c.say.format(shown).replace(/\s/g, "\u00a0"), hour: Number(c.hour.format(shown)) } : null));
  const [from, until] = hours;
  const up_ = (h: number) => (from < until ? h >= from && h < until : h >= from || h < until);
  const timed = there.filter((t) => t !== null);
  const awake = timed.filter((t) => up_(t.hour)).length;
  const words = !timed.length ? "" : awake === timed.length ? `Everyone is ${state}` : awake === 0 ? `Nobody is ${state}` : `${awake} of ${timed.length} ${awake === 1 ? "is" : "are"} ${state}`;
  const off = move === 0 ? "Now" : `${move > 0 ? "In" : ""} ${Math.floor(Math.abs(move) / 60) || ""}${Math.floor(Math.abs(move) / 60) ? " h" : ""}${Math.abs(move) % 60 ? ` ${Math.abs(move) % 60} min` : ""}${move < 0 ? " ago" : ""}`.trim();

  return (
    <section data-slot="moon-globe" aria-label={label} className={cn("moon-globe", className)} {...props}>
      <div ref={view} dir="ltr" className="moon-globe-view" data-plain={plain || undefined} role="group" aria-label="Globe. Arrow keys turn it" tabIndex={0} onPointerDown={down} onPointerMove={drag} onPointerUp={up} onPointerCancel={up} onKeyDown={keys}>
        <canvas ref={canvas} aria-hidden />
        <canvas ref={lines} aria-hidden />
        {places.map((p, i) => {
          const t = there[i];
          return (
            <button
              key={p.id ?? p.name}
              ref={(el) => {
                tags.current[i] = el;
              }}
              type="button"
              className="moon-globe-place"
              aria-pressed={chosen === i}
              data-side="right"
              onFocus={(e) => e.currentTarget.matches(":focus-visible") && turnTo(p)}
              onClick={() => choose(chosen === i ? null : i)}
            >
              <i aria-hidden />
              <span>{p.name}{t && " "}{t && <em>{up_(t.hour) ? <Sun aria-hidden /> : <Moon aria-hidden />}{t.text}</em>}</span>
            </button>
          );
        })}
      </div>
      {time && (
        <div className="moon-globe-foot">
          <p className="moon-globe-words" dir="auto" aria-live="polite">{words}</p>
          <input type="range" min={-720} max={720} step={15} value={move} aria-label="Move the time" aria-valuetext={`${off}${words ? `. ${words}` : ""}`} onChange={(e) => setMove(Number(e.target.value))} />
          <button type="button" className="moon-globe-now" disabled={move === 0} onClick={() => setMove(0)} aria-label={move === 0 ? "Now" : "Back to now"}>{off}</button>
        </div>
      )}
    </section>
  );
}

"use client";

import { Home } from "./page";
import { Plates } from "./plates";

export const Screen = () => <Home first={<Plates />} also={["clock", "trip"]} />;

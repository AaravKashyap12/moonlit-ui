"use client";

import { Home } from "./page";
import { One } from "./one";

export const Screen = () => <Home first={<One />} also={["trip"]} />;

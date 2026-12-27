"use client";

import dynamic from "next/dynamic";

export const Loader = dynamic(() => import("./Builder"), { ssr: false });

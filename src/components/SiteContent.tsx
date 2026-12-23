"use client";
import { createContext, useContext } from "react";
import { emptyContent } from "@/lib/content";

// What the admin page saved, handed down from the layout.
const SavedContent = createContext(emptyContent);
export const SiteContent = SavedContent.Provider;
export const useSiteContent = () => useContext(SavedContent);

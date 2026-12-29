import { Config } from "@remotion/cli/config";

// Serve plates/ and aux_maps/ directly from pipeline/ without duplicating assets
Config.setPublicDir("../");
Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);

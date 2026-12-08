import {describe,it,expect} from "vitest";
import {processPixels} from "./visionPixels";
describe("browser image processing",()=>{
 it("computes luminance and preserves alpha",()=>{const r=processPixels(new Uint8ClampedArray([255,0,0,128]),1,1,"gray");expect(Array.from(r.pixels)).toEqual([76,76,76,128]);});
 it("segments intensities at threshold",()=>{const r=processPixels(new Uint8ClampedArray([0,0,0,255,255,255,255,255]),2,1,"threshold");expect(r.foregroundFraction).toBe(.5);expect(r.pixels[4]).toBe(255);});
 it("has no edges on a constant image",()=>{const r=processPixels(new Uint8ClampedArray(36).fill(100),3,3,"sobel");expect(r.pixels[16]).toBe(0);});
});

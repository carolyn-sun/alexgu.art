// A width-based srcset takes precedence over src, even after the original loads.
export function showOriginal(image: HTMLImageElement, url: string) {
  image.src = url;
  image.removeAttribute("srcset");
  image.removeAttribute("sizes");
}

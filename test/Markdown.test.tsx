import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Markdown } from "../src/markdown/index";
import { rehypeRaw } from "../src/markdown/raw-html";

describe("Markdown", () => {
  it("opens image previews from the keyboard and restores focus after escape", async () => {
    render(<Markdown source="![Diagram](https://example.com/diagram.png)" />);

    const image = screen.getByRole("button", { name: "Open image preview: Diagram" });
    image.focus();
    fireEvent.keyDown(image, { key: "Enter" });

    expect(screen.getByRole("dialog", { name: "Image preview: Diagram" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Close" })).toHaveFocus();
    const closeButton = screen.getByRole("button", { name: "Close" });
    const tabEvent = new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true });
    closeButton.dispatchEvent(tabEvent);

    expect(tabEvent.defaultPrevented).toBe(true);
    expect(closeButton).toHaveFocus();

    fireEvent.keyDown(window, { key: "Escape" });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Open image preview: Diagram" })).toHaveFocus();
    });
  });

  it("renders a video player for mp4 sources instead of an image", () => {
    const { container } = render(<Markdown source="![Demo](/images/demo.mp4)" />);

    const video = container.querySelector("video");
    expect(video).toHaveAttribute("src", "/images/demo.mp4");
    expect(video).toHaveAttribute("aria-label", "Demo");
    expect(video).toHaveAttribute("controls");
    expect(container.querySelector("img")).toBeNull();
  });

  it("shows allowed HTML only with rawHtmlPlugin, and never scripts or event handlers", () => {
    const source = 'DDC<sup onclick="x()">[1]</sup> <script>x</script><img src="https://example.com/a.png" onerror="x()">';

    const plain = render(<Markdown source={source} />).container;
    expect(plain.querySelector("sup")).toBeNull();
    expect(plain).toHaveTextContent("DDC[1]");

    const { container } = render(<Markdown source={source} rawHtmlPlugin={rehypeRaw} />);
    expect(container.querySelector("sup")).toHaveTextContent("[1]");
    expect(container.querySelector("sup")).not.toHaveAttribute("onclick");
    expect(container.querySelector("img")).not.toHaveAttribute("onerror");
    expect(container.querySelector("script")).toBeNull();
  });

  it("opens external links in a new tab, keeps internal links in the router and drops unsafe ones", () => {
    render(
      <MemoryRouter>
        <Markdown source="[out](https://example.com) [in](/en/terms) [bad](javascript:alert(1))" />
      </MemoryRouter>,
    );

    const out = screen.getByRole("link", { name: "out" });
    expect(out).toHaveAttribute("target", "_blank");
    expect(out).toHaveAttribute("rel", "noopener noreferrer");
    expect(out).not.toHaveAttribute("node");
    expect(screen.getByRole("link", { name: "in" })).toHaveAttribute("href", "/en/terms");
    expect(screen.getByText("bad").getAttribute("href") ?? "").not.toContain("javascript");
  });

  it("gives h2 headings an id and disables task list checkboxes", () => {
    const { container } = render(<Markdown source={"## 1. Fund *design*\n\n- [x] done"} />);

    expect(container.querySelector("h2")).toHaveAttribute("id", "1-fund-design");
    expect(container.querySelector("input")).toBeDisabled();
  });

  it.each([undefined, rehypeRaw])("links footnotes and their references both ways", (rawHtmlPlugin) => {
    const { container } = render(
      <Markdown
        source={"DDC[^1]\n\n[^1]: Source one"}
        rawHtmlPlugin={rawHtmlPlugin}
        footnoteLabels={{ footnotes: "脚注", backToReference: "返回正文" }}
      />,
    );
    const target = (link: Element) => container.querySelector(link.getAttribute("href")!);

    const ref = screen.getByRole("link", { name: "1" });
    const back = screen.getByRole("link", { name: "返回正文" });
    expect(target(ref)).toHaveTextContent("Source one");
    expect(target(back)).toBe(ref);
    expect(screen.getByRole("heading", { name: "脚注" })).toHaveAttribute("id", ref.getAttribute("aria-describedby"));
  });

  it("copies a code block when labels are given", async () => {
    const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    render(<Markdown source={"```\nnpm ci\n```"} copyLabels={{ copy: "Copy", copied: "Copied" }} />);

    fireEvent.click(screen.getByRole("button", { name: "Copy" }));

    expect(writeText).toHaveBeenCalledWith("npm ci");
    expect(await screen.findByRole("button", { name: "Copied" })).toBeInTheDocument();
  });
});

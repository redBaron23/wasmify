// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const toast = vi.fn();
vi.mock("sonner", () => ({ toast }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

class FakeWorker extends EventTarget {
  state = "installing";
  postMessage = vi.fn();
  setState(state: string) {
    this.state = state;
    this.dispatchEvent(new Event("statechange"));
  }
}

class FakeRegistration extends EventTarget {
  waiting: FakeWorker | null = null;
  installing: FakeWorker | null = null;
  update = vi.fn(async () => {});
}

class FakeContainer extends EventTarget {
  controller: object | null = null;
  registration = new FakeRegistration();
  register = vi.fn(async () => this.registration);
  ready = Promise.resolve(this.registration);
}

let container: FakeContainer;
let root: Root;
let host: HTMLDivElement;
const reload = vi.fn();

async function render() {
  const { ServiceWorkerRegistration } = await import("./service-worker-registration");
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  await act(async () => {
    root.render(<ServiceWorkerRegistration />);
  });
}

beforeEach(() => {
  vi.stubEnv("NODE_ENV", "production");
  container = new FakeContainer();
  Object.defineProperty(navigator, "serviceWorker", { value: container, configurable: true });
  Object.defineProperty(window, "location", {
    value: { ...window.location, reload },
    configurable: true,
  });
  window.matchMedia = vi.fn(() => ({ matches: false }) as unknown as MediaQueryList);
  toast.mockClear();
  reload.mockClear();
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.unstubAllEnvs();
});

describe("ServiceWorkerRegistration", () => {
  it("registers /sw.js for the whole site", async () => {
    await render();
    expect(container.register).toHaveBeenCalledWith("/sw.js", { scope: "/" });
    expect(toast).not.toHaveBeenCalled();
  });

  it("waits for the page's load event before registering", async () => {
    Object.defineProperty(document, "readyState", { value: "loading", configurable: true });
    try {
      await render();
      expect(container.register).not.toHaveBeenCalled();
      await act(async () => {
        window.dispatchEvent(new Event("load"));
      });
      expect(container.register).toHaveBeenCalledOnce();
    } finally {
      delete (document as { readyState?: string }).readyState;
    }
  });

  it("does not register in development", async () => {
    vi.stubEnv("NODE_ENV", "development");
    await render();
    expect(container.register).not.toHaveBeenCalled();
  });

  it("prompts to reload when an update finishes installing", async () => {
    container.controller = {};
    await render();

    const worker = new FakeWorker();
    container.registration.installing = worker;
    container.registration.dispatchEvent(new Event("updatefound"));
    worker.setState("installed");

    // sonner is imported on first use (src/lib/toast.ts).
    await vi.waitFor(() => expect(toast).toHaveBeenCalledOnce());
    const options = toast.mock.calls[0][1];
    expect(options.duration).toBe(Infinity);

    // "Reload" asks the waiting worker to take over…
    options.action.onClick();
    expect(worker.postMessage).toHaveBeenCalledWith({ type: "SKIP_WAITING" });
    // …and the page reloads once it controls the page.
    container.dispatchEvent(new Event("controllerchange"));
    expect(reload).toHaveBeenCalledOnce();
  });

  it("prompts for a worker that was already waiting", async () => {
    container.controller = {};
    container.registration.waiting = new FakeWorker();
    await render();
    await vi.waitFor(() => expect(toast).toHaveBeenCalledOnce());
  });

  it("does not prompt or reload on the first install", async () => {
    await render();
    const worker = new FakeWorker();
    container.registration.installing = worker;
    container.registration.dispatchEvent(new Event("updatefound"));
    worker.setState("installed");
    container.dispatchEvent(new Event("controllerchange"));
    expect(toast).not.toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
  });

  it("shows an offline indicator", async () => {
    await render();
    expect(host.querySelector('[data-testid="offline-indicator"]')).toBeNull();

    Object.defineProperty(navigator, "onLine", { value: false, configurable: true });
    await act(async () => {
      window.dispatchEvent(new Event("offline"));
    });
    expect(host.querySelector('[data-testid="offline-indicator"]')).not.toBeNull();

    Object.defineProperty(navigator, "onLine", { value: true, configurable: true });
    await act(async () => {
      window.dispatchEvent(new Event("online"));
    });
    expect(host.querySelector('[data-testid="offline-indicator"]')).toBeNull();
  });
});

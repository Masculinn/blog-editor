import {
  $create,
  $getState,
  $setState,
  createState,
  DecoratorNode,
} from "lexical";
import type { JSX } from "react";
import { IframeBlock } from "./iframe-block";
import { type IframeData, parseIframe, serializeIframe } from "./iframe-data";

const frameState = createState("frame", { parse: parseIframe });

export class IframeNode extends DecoratorNode<JSX.Element | null> {
  $config() {
    return this.config("iframe", {
      extends: DecoratorNode,
      stateConfigs: [{ flat: true, stateConfig: frameState }],
    });
  }

  createDOM() {
    const element = document.createElement("div");
    element.className = "my-5";
    return element;
  }

  updateDOM() {
    return false;
  }

  isInline() {
    return false;
  }

  setFrame(frame: IframeData) {
    return $setState(this, frameState, frame);
  }

  getTextContent() {
    const frame = $getState(this, frameState);
    return frame ? serializeIframe(frame) : "";
  }

  decorate() {
    const frame = $getState(this, frameState);
    return frame && <IframeBlock frame={frame} nodeKey={this.getKey()} />;
  }
}

export function $createIframeNode(frame: IframeData) {
  return $create(IframeNode).setFrame(frame);
}

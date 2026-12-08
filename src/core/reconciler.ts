import { createContext } from 'react';
import createReconciler from 'react-reconciler';
import { DefaultEventPriority, NoEventPriority } from 'react-reconciler/constants.js';
import { ElementNode, TextNode, type ElementType } from './dom.js';

interface HostContext {
  insideText: boolean;
}

let currentUpdatePriority: number = NoEventPriority;

function isElementType(type: string): type is Exclude<ElementType, 'ytui-root'> {
  return type === 'ytui-box' || type === 'ytui-text' || type === 'ytui-span';
}

function propsWithoutChildren(props: Record<string, unknown>): Record<string, unknown> {
  const { children: _children, ...rest } = props;
  return rest;
}

type Reconciler = ReturnType<typeof makeReconciler>;

function makeReconciler() {
  return createReconciler<
    string, // Type
    Record<string, unknown>, // Props
    ElementNode, // Container
    ElementNode, // Instance
    TextNode, // TextInstance
    never, // ActivityInstance
    never, // SuspenseInstance
    never, // HydratableInstance
    never, // FormInstance
    ElementNode, // PublicInstance
    HostContext, // HostContext
    never, // ChildSet
    ReturnType<typeof setTimeout>, // TimeoutHandle
    -1, // NoTimeout
    null, // TransitionStatus
    null, // SuspendedState
    never, // RendererInspectionConfig
    never, // FormStateMarkerInstance
    never, // HoistableRoot
    never // Resource
  >({
    rendererPackageName: '@ybz/y-tui',
    rendererVersion: '0.1.0',
    extraDevToolsConfig: null,
    supportsMutation: true,
    supportsPersistence: false,
    supportsHydration: false,
    supportsMicrotasks: true,
    scheduleMicrotask: queueMicrotask,
    isPrimaryRenderer: false,
    warnsIfNotActing: true,
    noTimeout: -1,
    scheduleTimeout: setTimeout,
    cancelTimeout: (id) => {
      clearTimeout(id);
    },
    getRootHostContext: () => ({ insideText: false }),
    getChildHostContext: (parent, type) => {
      const insideText = type === 'ytui-text' || type === 'ytui-span';
      return parent.insideText === insideText ? parent : { insideText };
    },
    createInstance: (type, props, _root, hostContext) => {
      if (!isElementType(type)) throw new Error(`Y-TUI: unknown host element <${type}>`);
      if (hostContext.insideText && type === 'ytui-box') {
        throw new Error('Y-TUI: <Box> cannot be nested inside <Text>.');
      }
      return new ElementNode(type, propsWithoutChildren(props));
    },
    createTextInstance: (text, _root, hostContext) => {
      if (!hostContext.insideText) {
        throw new Error(`Y-TUI: text strings must be rendered inside <Text>. Got "${text}".`);
      }
      return new TextNode(text);
    },
    appendInitialChild: (parent, child) => {
      parent.appendChild(child);
    },
    finalizeInitialChildren: (_instance, type, props) => type === 'ytui-box' && props.autoFocus === true,
    shouldSetTextContent: () => false,
    getPublicInstance: (instance) => instance as ElementNode,
    prepareForCommit: () => null,
    resetAfterCommit: (container) => {
      container.owner?.onCommit();
    },
    preparePortalMount: () => undefined,
    getCurrentUpdatePriority: () => currentUpdatePriority,
    setCurrentUpdatePriority: (p) => {
      currentUpdatePriority = p;
    },
    resolveUpdatePriority: () => (currentUpdatePriority === NoEventPriority ? DefaultEventPriority : currentUpdatePriority),
    trackSchedulerEvent: () => undefined,
    resolveEventType: () => null,
    resolveEventTimeStamp: () => -1.1,
    shouldAttemptEagerTransition: () => false,
    getInstanceFromNode: () => null,
    beforeActiveInstanceBlur: () => undefined,
    afterActiveInstanceBlur: () => undefined,
    prepareScopeUpdate: () => undefined,
    getInstanceFromScope: () => null,
    detachDeletedInstance: () => undefined,
    requestPostPaintCallback: () => undefined,
    maySuspendCommit: () => false,
    maySuspendCommitOnUpdate: () => false,
    maySuspendCommitInSyncRender: () => false,
    preloadInstance: () => true,
    startSuspendingCommit: () => null,
    suspendInstance: () => undefined,
    waitForCommitToBeReady: () => null,
    suspendOnActiveViewTransition: () => undefined,
    getSuspendedCommitReason: () => null,
    NotPendingTransition: null,
    HostTransitionContext: createContext(null) as never,
    resetFormInstance: () => undefined,
    bindToConsole: (methodName, args, badgeName) => {
      const method = (console as unknown as Record<string, (...a: unknown[]) => void>)[methodName] ?? console.log;
      return method.bind(console, `[${badgeName}]`, ...(args as unknown[]));
    },
    appendChild: (parent, child) => {
      parent.appendChild(child);
    },
    appendChildToContainer: (container, child) => {
      container.appendChild(child);
    },
    insertBefore: (parent, child, before) => {
      parent.insertBefore(child, before);
    },
    insertInContainerBefore: (container, child, before) => {
      container.insertBefore(child, before);
    },
    removeChild: (parent, child) => {
      parent.removeChild(child);
    },
    removeChildFromContainer: (container, child) => {
      container.removeChild(child);
    },
    clearContainer: (container) => {
      for (const c of [...container.children]) container.removeChild(c);
    },
    commitTextUpdate: (textInstance, _old, next) => {
      textInstance.text = next;
      textInstance.parent?.markTextDirty();
    },
    commitUpdate: (instance, _type, _prev, next) => {
      instance.setProps(propsWithoutChildren(next));
    },
    commitMount: (instance) => {
      instance.focus();
    },
    hideInstance: (instance) => {
      if (instance.type === 'ytui-box') instance.setProps({ ...instance.props, display: 'none' });
    },
    unhideInstance: (instance, props) => {
      instance.setProps(propsWithoutChildren(props));
    },
    hideTextInstance: (textInstance) => {
      textInstance.text = '';
      textInstance.parent?.markTextDirty();
    },
    unhideTextInstance: (textInstance, text) => {
      textInstance.text = text;
      textInstance.parent?.markTextDirty();
    },
    resetTextContent: () => undefined,
  });
}

let instance: Reconciler | undefined;

/** The shared reconciler, created on first use (no work at import time). */
export function getReconciler(): Reconciler {
  instance ??= makeReconciler();
  return instance;
}

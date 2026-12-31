import type * as JSX from 'estree-jsx';
import type { ComponentNames } from './component-names';
import { isNamelessComponent, LABEL_PROPS } from './components';
import type { JsxAttributeItem } from './jsx';
import { elementName, getProp, hasSpreadProps } from './jsx';
import { attributeValue, unwrap } from './static-value';

type JsxChild = JSX.JSXElement['children'][number];

/** What `mayProvideName` needs to tell text, icons and layout views apart. */
export interface NameOptions {
  readonly components: ComponentNames;
  readonly textComponents: readonly string[];
  readonly iconComponents: readonly string[];
}

/** A label prop that is present and not a known empty string. */
export function hasLabel(attributes: readonly JsxAttributeItem[]): boolean {
  return LABEL_PROPS.some((name) => {
    const prop = getProp(attributes, name);
    if (prop === undefined) return false;
    const value = attributeValue(prop);
    return !(value.known && typeof value.value === 'string' && value.value.trim() === '');
  });
}

/** The value of a prop when it is a string written in the code. */
export function knownString(attributes: readonly JsxAttributeItem[], name: string): string | undefined {
  const prop = getProp(attributes, name);
  if (prop === undefined) return undefined;
  const value = attributeValue(prop);
  return value.known && typeof value.value === 'string' ? value.value : undefined;
}

/**
 * True when the children may give the element a name: text, a labelled child, or
 * anything a rule can't see into (a variable, a call, an unknown component).
 * Only images, icons and empty layout views are known to have no name.
 */
export function mayProvideName(children: readonly JsxChild[], options: NameOptions): boolean {
  return children.some((child) => {
    switch (child.type) {
      case 'JSXText':
        return child.value.trim() !== '';
      case 'JSXExpressionContainer': {
        if (child.expression.type === 'JSXEmptyExpression') return false;
        const inner = unwrap(child.expression);
        if (inner.type === 'Literal') return typeof inner.value === 'string' && inner.value.trim() !== '';
        return true;
      }
      case 'JSXFragment':
        return mayProvideName(child.children, options);
      case 'JSXElement': {
        const name = elementName(child.openingElement);
        const { attributes } = child.openingElement;
        if (hasLabel(attributes) || hasSpreadProps(attributes)) return true;
        if (options.components.isTextComponent(name, options.textComponents)) {
          return mayProvideName(child.children, options);
        }
        // Icon sets come from many packages, so they go by name. A renamed Image is found by its import.
        if (isNamelessComponent(name, options.iconComponents) || isNamelessComponent(options.components.resolve(name) ?? '', [])) {
          const alt = knownString(attributes, 'alt');
          return alt !== undefined && alt.trim() !== '';
        }
        if (options.components.isContainer(name)) return mayProvideName(child.children, options);
        return true;
      }
      default:
        return true;
    }
  });
}

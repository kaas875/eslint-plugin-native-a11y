import { hasLabel, knownString, mayProvideName } from '../util/accessible-name';
import type { NameOptions } from '../util/accessible-name';
import { createComponentNames } from '../util/component-names';
import { createRule, optionsSchema, STRING_LIST_SCHEMA, stringListConfig } from '../util/create-rule';
import { isHiddenFromAssistiveTech } from '../util/hidden';
import type { JsxAttributeItem } from '../util/jsx';
import { elementName, getProp, hasProp, hasSpreadProps } from '../util/jsx';
import { attributeValue, looseBoolean } from '../util/static-value';

/** `role` wins over `accessibilityRole` in React Native, so a dynamic `role` makes the result unknown. */
function isHeading(attributes: readonly JsxAttributeItem[]): boolean {
  if (hasProp(attributes, 'role')) return knownString(attributes, 'role') === 'heading';
  return knownString(attributes, 'accessibilityRole') === 'header';
}

/** `alt` names an image. Only a known empty string (or no `alt`) leaves it without a name. */
function hasAlt(attributes: readonly JsxAttributeItem[]): boolean {
  const alt = getProp(attributes, 'alt');
  if (alt === undefined) return false;
  const value = attributeValue(alt);
  return !(value.known && typeof value.value === 'string' && value.value.trim() === '');
}

export default createRule('heading-has-name', {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Require text or a label on headings, so screen reader users who jump between headings hear where they are (WCAG 2.4.6).',
    },
    schema: optionsSchema(
      { textComponents: STRING_LIST_SCHEMA, iconComponents: STRING_LIST_SCHEMA },
      { allowUnknown: false },
    ),
    messages: {
      missingName:
        '<{{element}}> is a heading with no text, so screen reader users who jump to it hear nothing useful. Put the heading text inside it, or add accessibilityLabel or aria-label.',
    },
  },
  createOnce(context) {
    const components = createComponentNames(() => context.sourceCode.ast);
    let options: NameOptions = { components, textComponents: [], iconComponents: [] };
    return {
      before() {
        components.reset();
        options = {
          components,
          textComponents: stringListConfig(context.options, context.settings, 'textComponents'),
          iconComponents: stringListConfig(context.options, context.settings, 'iconComponents'),
        };
      },
      JSXElement(node) {
        const opening = node.openingElement;
        const { attributes } = opening;
        if (!isHeading(attributes)) return;
        const name = elementName(opening);
        if (!components.isHostComponent(name, [])) return;
        // has-accessible-name already reports a touchable with no name, whatever its role.
        if (components.isTouchable(name, [])) return;
        if (hasSpreadProps(attributes) || hasLabel(attributes)) return;
        if (looseBoolean(getProp(attributes, 'accessible')) === false || isHiddenFromAssistiveTech(attributes)) return;
        // `<Text role="heading" children={title} />` passes its text as a prop.
        if (hasProp(attributes, 'children')) return;
        const resolved = components.resolve(name);
        if ((resolved === 'Image' || resolved === 'Animated.Image') && hasAlt(attributes)) return;
        if (mayProvideName(node.children, options)) return;
        context.report({ node: opening, messageId: 'missingName', data: { element: name } });
      },
    };
  },
});

import type { NameOptions } from '../util/accessible-name';
import { hasLabel, knownString, mayProvideName } from '../util/accessible-name';
import { createRule, optionsSchema, STRING_LIST_SCHEMA, stringListConfig } from '../util/create-rule';
import { createComponentNames } from '../util/component-names';
import { INTERACTIVE_ROLES } from '../util/components';
import type { JsxAttributeItem } from '../util/jsx';
import { elementName, getProp, hasSpreadProps } from '../util/jsx';
import { isHiddenFromAssistiveTech } from '../util/hidden';
import { looseBoolean } from '../util/static-value';

/** React Native's own controls that need a label even without `onPress`. `Slider` moved to the community package. */
const CONTROLS: readonly string[] = ['Switch', 'Slider'];

/** Routers whose `Link` is pressable, so it needs a name like any touchable. */
const LINK_SOURCES: readonly string[] = ['expo-router', '@react-navigation/native'];

function isHidden(attributes: readonly JsxAttributeItem[]): boolean {
  return looseBoolean(getProp(attributes, 'accessible')) === false || isHiddenFromAssistiveTech(attributes);
}

export default createRule('has-accessible-name', {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Require an accessible name on switches, sliders, touchables and on elements with an interactive role, from a label prop or from text inside them (WCAG 4.1.2).',
    },
    schema: optionsSchema(
      {
        touchables: STRING_LIST_SCHEMA,
        textComponents: STRING_LIST_SCHEMA,
        iconComponents: STRING_LIST_SCHEMA,
      },
      { allowUnknown: false },
    ),
    messages: {
      missingName:
        '<{{element}}> has no accessible name, so screen readers announce it without saying what it does. Add accessibilityLabel or aria-label, or text inside it.',
      missingControlName:
        '<{{element}}> has no accessible name, so screen readers announce it without saying what it controls. Add accessibilityLabel or aria-label.',
    },
  },
  createOnce(context) {
    let touchables: string[] = [];
    const components = createComponentNames(() => context.sourceCode.ast);
    let options: NameOptions = { components, textComponents: [], iconComponents: [] };
    return {
      before() {
        touchables = stringListConfig(context.options, context.settings, 'touchables');
        components.reset();
        options = {
          components,
          textComponents: stringListConfig(context.options, context.settings, 'textComponents'),
          iconComponents: stringListConfig(context.options, context.settings, 'iconComponents'),
        };
      },
      JSXElement(node) {
        const opening = node.openingElement;
        const name = elementName(opening);
        const { attributes } = opening;
        const role = knownString(attributes, 'role') ?? knownString(attributes, 'accessibilityRole');
        // A custom component with a role names itself from its own props
        // (`<Chip role="checkbox" label="…" />`), so only React Native's components count.
        const control = CONTROLS.includes(components.resolve(name) ?? '');
        const link = components.isImportedFrom(name, 'Link', LINK_SOURCES);
        // `asChild` hands the press to the child, which this rule checks on its own.
        // A dynamic `asChild` might be on, so only a known `false` keeps the Link in scope.
        const asChild = getProp(attributes, 'asChild');
        if (link && asChild !== undefined && looseBoolean(asChild) !== false) return;
        const isInteractive =
          ((control || link || components.isTouchable(name, touchables)) && role !== 'none' && role !== 'presentation') ||
          (role !== undefined && INTERACTIVE_ROLES.includes(role) && components.isHostComponent(name, touchables));
        if (!isInteractive) return;
        if (hasSpreadProps(attributes) || isHidden(attributes) || hasLabel(attributes)) return;
        if (mayProvideName(node.children, options)) return;
        context.report({
          node: opening,
          // A switch or slider has no children to carry a name, so only a label fixes it.
          messageId: control ? 'missingControlName' : 'missingName',
          data: { element: name },
        });
      },
    };
  },
});

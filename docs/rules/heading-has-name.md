# `native-a11y/heading-has-name`

Requires text or a label on headings: elements with `role="heading"` or `accessibilityRole="header"`.

**Configs:** `strict`

## Why

Screen reader users jump from heading to heading to find their place on a screen. An empty heading is a stop that says nothing.

The name can come from text inside the element, `accessibilityLabel`, `aria-label`, `aria-labelledby` / `accessibilityLabelledBy`, or an image with `alt`.

The rule only reports what it can be sure of. Text from a variable, a function call or a component it doesn't know is assumed to give a name. It reports when the heading is empty, or its only content is images, icons, SVG or empty layout views.

Only React Native's own components are checked. A component of your own, such as `<SectionHeader role="heading" title="Orders" />`, is assumed to name itself from its props. See [Which components are checked](../../README.md#which-components-are-checked).

Elements with spread props, and elements screen readers skip (`accessible={false}`, `aria-hidden={true}`, or hidden on both iOS and Android), are not reported. Touchables such as `Pressable` are left to [has-accessible-name](has-accessible-name.md), so each one is reported once.

**WCAG:** [2.4.6 Headings and Labels](https://www.w3.org/WAI/WCAG22/Understanding/headings-and-labels) (Level AA)

## Examples

Incorrect:

```jsx
<Text role="heading"></Text>

<View accessible accessibilityRole="header">
  <Icon name="star" />
</View>
```

Correct:

```jsx
<Text role="heading">Orders</Text>

<Text role="heading">{title}</Text>

<View accessible accessibilityRole="header" accessibilityLabel="Favourites">
  <Icon name="star" />
</View>
```

## Options

Both options are lists of component names. They can also be set once in `settings['native-a11y']`, and are merged with the rule's options.

- `textComponents`: components that render their children as text, like `Text` (for example `Typography`). Unknown components are already assumed to give a name; list a component here only if it wraps `Text` and you want an empty one inside a heading reported.
- `iconComponents`: extra components that never carry a name. Components named `*Icon` and the `@expo/vector-icons` sets are built in.

## Compared with eslint-plugin-react-native-a11y

New rule.

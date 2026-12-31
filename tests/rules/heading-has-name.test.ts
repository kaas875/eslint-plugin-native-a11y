import rule from '../../src/rules/heading-has-name';
import { jsxTester, tsxTester } from '../helpers/rule-tester';

const missing = (element: string): { messageId: string; data: { element: string } } => ({
  messageId: 'missingName',
  data: { element },
});

jsxTester.run('heading-has-name', rule, {
  valid: [
    // Text inside gives the name.
    '<Text role="heading">Orders</Text>',
    '<Text accessibilityRole="header">Orders</Text>',
    '<Text role="heading">{"Orders"}</Text>',
    '<View accessible accessibilityRole="header"><Icon name="star" /><Text>Favourites</Text></View>',
    // A label prop gives the name.
    '<View accessible accessibilityRole="header" accessibilityLabel="Orders" />',
    '<View accessible role="heading" aria-label="Orders"><Icon name="star" /></View>',
    '<View accessible role="heading" aria-labelledby="title" />',
    '<View accessible role="heading" accessibilityLabel={title} />',
    // An image is named by its alt text.
    '<Image role="heading" source={logo} alt="Acme" />',
    '<Image role="heading" source={logo} alt={brand} />',
    '<View accessible role="heading"><Image source={logo} alt="Acme" /></View>',
    // Anything the rule can't see into is assumed to carry a name.
    '<Text role="heading">{title}</Text>',
    '<Text role="heading">{t("orders")}</Text>',
    '<Text role="heading">{isNew ? "New" : null}</Text>',
    '<Text role="heading" children={title} />',
    '<View accessible role="heading"><SectionTitle /></View>',
    '<Text role="heading" {...props} />',
    '<View accessible role="heading"><Text {...props} /></View>',
    // Not a heading, or not known to be one.
    '<Text></Text>',
    '<Text role={role}></Text>',
    '<Text accessibilityRole={isTitle ? "header" : undefined}></Text>',
    // `role` wins over `accessibilityRole`.
    '<Text role="none" accessibilityRole="header"></Text>',
    '<Text role={role} accessibilityRole="header"></Text>',
    // Screen readers skip it.
    '<View role="heading" accessible={false} />',
    '<Text role="heading" aria-hidden={true}></Text>',
    '<Text role="heading" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"></Text>',
    // Your own component names itself from its own props, even if it is called Text.
    '<SectionHeader role="heading" title="Orders" />',
    "import { Text } from './Text';\nconst a = <Text role=\"heading\" title=\"Orders\" />;",
    // has-accessible-name reports touchables.
    '<Pressable role="heading" onPress={toggle}><ChevronIcon /></Pressable>',
  ],
  invalid: [
    { code: '<Text role="heading"></Text>', errors: [missing('Text')] },
    { code: '<Text role="heading" />', errors: [missing('Text')] },
    { code: '<Text accessibilityRole="header">{""}</Text>', errors: [missing('Text')] },
    { code: '<Text role="heading">{/* TODO */}</Text>', errors: [missing('Text')] },
    { code: '<Text role="heading"> </Text>', errors: [missing('Text')] },
    {
      code: '<View accessible accessibilityRole="header"><Icon name="star" /></View>',
      errors: [missing('View')],
    },
    { code: '<View accessible role="heading"><View><Text></Text></View></View>', errors: [missing('View')] },
    { code: '<View accessible role="heading" accessibilityLabel=""><StarIcon /></View>', errors: [missing('View')] },
    { code: '<Image role="heading" source={logo} />', errors: [missing('Image')] },
    { code: '<Image role="heading" source={logo} alt="" />', errors: [missing('Image')] },
    // Hidden on iOS only, so Android still finds it.
    { code: '<Text role="heading" accessibilityElementsHidden></Text>', errors: [missing('Text')] },
    // React Native's components are found by their import.
    {
      code: "import { Text as T } from 'react-native';\nconst a = <T role=\"heading\"></T>;",
      errors: [missing('T')],
    },
    {
      code: "import * as RN from 'react-native';\nconst a = <RN.Text role=\"heading\"></RN.Text>;",
      errors: [missing('RN.Text')],
    },
    // Component lists, from the rule options and the project settings.
    {
      code: '<View accessible role="heading"><Typography></Typography></View>',
      options: [{ textComponents: ['Typography'] }],
      errors: [missing('View')],
    },
    {
      code: '<View accessible role="heading"><Glyph name="star" /></View>',
      settings: { 'native-a11y': { iconComponents: ['Glyph'] } },
      errors: [missing('View')],
    },
  ],
});

tsxTester.run('heading-has-name (TSX)', rule, {
  valid: ['<Text role="heading">{title as string}</Text>', '<Text role={"heading" as Role}>Orders</Text>'],
  invalid: [
    { code: '<Text role={"heading" as const}></Text>', errors: [missing('Text')] },
    { code: '<Text role="heading">{"" as string}</Text>', errors: [missing('Text')] },
  ],
});

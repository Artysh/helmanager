# Smart YAML Editor - Feature Documentation

## Overview
The Smart YAML Editor is an intelligent, structured form-based editor that parses YAML files and presents them as beautiful, easy-to-edit form fields. Users can edit values without touching the YAML structure, reducing errors and improving user experience.

## Features Implemented

### 🎯 Core Functionality

#### 1. **Intelligent YAML Parsing**
- Automatically parses YAML structure into editable fields
- Preserves comments, formatting, and structure
- Handles nested objects and arrays
- Supports multi-document YAML (separated by `---`)

#### 2. **Structured Form Fields**
Each YAML field is displayed as a beautiful card with:
- **Field Type Icon** - Visual indicator (string, number, boolean, object, array)
- **Field Name** - Clear, prominent display
- **Type Badge** - Shows the data type
- **Field Path** - Full dot-notation path (e.g., `metadata.name`)
- **Copy Path Button** - One-click copy of field path
- **Current Value** - Pre-filled in the input field
- **Smart Input** - Type-appropriate input (text, number, checkbox, array editor)

#### 3. **Multi-Document Support**
- Files with multiple YAML documents (separated by `---`) show tabs
- Each document can be edited independently
- Tab navigation: "Document 1", "Document 2", etc.

#### 4. **Hierarchical Display**
- Nested objects are indented for visual hierarchy
- Collapsible sections for object fields (expand/collapse)
- Auto-expand first level by default
- Smooth animations when expanding/collapsing

#### 5. **Type-Specific Editors**

**Strings:**
- Text input field
- Placeholder text guidance

**Numbers:**
- Numeric input with validation
- Automatic parsing to number type

**Booleans:**
- Checkbox toggle
- Shows "Enabled" / "Disabled" label

**Arrays:**
- Multiple input fields, one per array item
- Index badges for clarity
- Easy editing of list values

**Objects:**
- Visual grouping with gradient background
- Expandable/collapsible sections
- Contains child fields

### 🎨 Design & UX

#### Modern Styling
- **Gradient Backgrounds** - Blue/purple gradients for objects
- **Border Animations** - Hover effects and transitions
- **Type-Specific Colors** - Visual distinction between field types
- **Smooth Scrollbar** - Custom styled scrollbar matching theme
- **Responsive Layout** - Works on all screen sizes

#### Three Editor Modes

**1. Smart Editor (Default)**
- Structured form fields
- User-friendly, no YAML knowledge needed
- Prevents syntax errors
- Perfect for non-technical users

**2. Raw YAML**
- Full Monaco editor with syntax highlighting
- Advanced mode for power users
- Direct YAML manipulation
- Syntax validation

**3. Compare Changes**
- Side-by-side diff view
- Visual comparison of changes
- Shows additions/deletions
- Color-coded modifications

### 🔄 Real-Time Updates
- Changes are immediately reflected
- YAML is automatically rebuilt when values change
- Preserves original structure and comments
- No manual YAML formatting needed

### 📋 User Experience Features

#### Copy Field Path
- Click the copy icon next to any field
- Copies the full field path (e.g., `spec.replicas`)
- Useful for documentation or debugging
- Visual feedback with checkmark

#### Visual Hierarchy
- Left margin indentation shows nesting level
- Each level adds 24px of indent
- Clear parent-child relationships
- Easy to scan and understand structure

#### Helpful Hints
- Mode descriptions at the top of each tab
- Type indicators on every field
- Placeholder text in empty fields
- Loading states while parsing

## Technical Implementation

### Components

#### `StructuredYamlEditor`
**Location:** `components/editor/structured-yaml-editor.tsx`

**Props:**
- `value: string` - YAML content to edit
- `onChange: (value: string) => void` - Callback when content changes
- `height?: string` - Container height (default: "600px")

**Key Features:**
- Uses `yaml` library for parsing
- Maintains state for edited values
- Handles expand/collapse state
- Supports multi-document YAML

**Functions:**
- `parseYaml()` - Parses YAML into field structure
- `rebuildYaml()` - Reconstructs YAML from edited values
- `renderField()` - Renders individual form fields
- `toggleSection()` - Expands/collapses object sections
- `copyFieldPath()` - Copies field path to clipboard

### Updated Components

#### `FileEditor`
**Location:** `components/files/file-editor.tsx`

**Changes:**
- Added `StructuredYamlEditor` import
- Changed default tab to 'structured'
- Added 3-tab layout: Smart Editor | Raw YAML | Compare Changes
- Added informational headers for each mode
- Added `Boxes` icon for Smart Editor

### Styling

#### Global CSS
**Location:** `app/globals.css`

**New Utilities:**
- `.animate-slide-in` - Smooth slide-in animation
- `.smooth-scroll` - Custom scrollbar styling
- Webkit scrollbar customization

## Usage Guide

### For End Users

1. **Open a File**
   - Navigate to Inventory
   - Click on any YAML file

2. **Smart Editor Tab (Default)**
   - See all fields displayed as form inputs
   - Edit values directly in the input fields
   - Click expand/collapse arrows on objects
   - Copy field paths for reference

3. **Array Editing**
   - See numbered badges for each item
   - Edit each array item in its own field
   - Values update in real-time

4. **Boolean Editing**
   - Use checkbox to toggle true/false
   - See "Enabled"/"Disabled" label

5. **Multi-Document Files**
   - See document tabs at the top
   - Click tabs to switch between documents
   - Edit each document independently

6. **Raw YAML Tab**
   - Switch to advanced editing mode
   - Full Monaco editor with syntax highlighting
   - Use for complex edits

7. **Compare Changes Tab**
   - Review all changes before committing
   - See side-by-side diff
   - Green = additions, Red = deletions

### For Developers

#### Adding New Field Types
Extend the `renderField` function in `StructuredYamlEditor`:

```typescript
case 'custom-type':
  return (
    <CustomInput
      value={currentValue}
      onChange={(val) => updateField(field.path, val)}
    />
  );
```

#### Customizing Field Display
Modify the `getTypeIcon` function to add custom icons:

```typescript
case 'custom-type':
  return <CustomIcon className="h-3.5 w-3.5" />;
```

## Benefits

### For Non-Technical Users
- ✅ No YAML knowledge required
- ✅ Can't break YAML syntax
- ✅ Clear, visual field editing
- ✅ Type-safe inputs (numbers, booleans)
- ✅ Intuitive interface

### For Technical Users
- ✅ Quick editing of specific values
- ✅ Field path copying for CLI/scripts
- ✅ Visual hierarchy understanding
- ✅ Can switch to raw mode when needed
- ✅ All changes tracked in diff view

### For Organizations
- ✅ Reduced editing errors
- ✅ Faster onboarding
- ✅ Audit trail of changes
- ✅ GitOps workflow maintained
- ✅ Consistent formatting

## Examples

### Before (Raw YAML)
```yaml
metadata:
  name: my-app
  namespace: production
spec:
  replicas: 3
  image:
    repository: nginx
    tag: latest
  resources:
    limits:
      cpu: "1"
      memory: "1Gi"
```

### After (Smart Editor)
Shows as beautiful form fields:

```
📦 metadata (object)
  ├─ name: [my-app        ]
  └─ namespace: [production   ]

📦 spec (object)
  ├─ replicas: [3]
  ├─ 📦 image (object)
  │   ├─ repository: [nginx       ]
  │   └─ tag: [latest      ]
  └─ 📦 resources (object)
      └─ 📦 limits (object)
          ├─ cpu: [1]
          └─ memory: [1Gi       ]
```

Each value is an editable input field with proper type handling.

## Future Enhancements

### Planned Features
1. **Schema Validation** - Validate against Kubernetes schemas
2. **Auto-Complete** - Suggest values based on context
3. **Field Help Text** - Show documentation for each field
4. **Templates** - Pre-fill common patterns
5. **Bulk Edit** - Edit multiple similar fields at once
6. **Search Fields** - Quick search/filter fields
7. **Field Dependencies** - Show/hide fields based on other values
8. **History** - Undo/redo field changes
9. **Import/Export** - Save/load field sets
10. **Validation Rules** - Custom validation per field

### Nice-to-Have
- Field descriptions from inline comments
- Required field indicators
- Field groups/sections
- Drag-and-drop array reordering
- Color picker for color fields
- Date picker for date fields
- Enum dropdowns for known values

## Troubleshooting

### Issue: Fields not updating
**Solution:** Check that `onChange` prop is called correctly. Ensure YAML parsing succeeds.

### Issue: Array items not editable
**Solution:** Verify array is properly detected as type 'array' in parsing logic.

### Issue: Nested objects not showing
**Solution:** Click expand arrow on parent object. Check `expandedSections` state.

### Issue: Changes not saving
**Solution:** Ensure `rebuildYaml` function is called and returns valid YAML.

## Performance Considerations

- **Large Files** - Files with 1000+ fields may be slow. Consider pagination.
- **Deep Nesting** - Very deep objects (10+ levels) may impact rendering.
- **Arrays** - Very large arrays (100+ items) should use virtual scrolling.
- **Real-time Updates** - Debounce onChange for better performance.

## Conclusion

The Smart YAML Editor transforms the intimidating task of editing YAML into a pleasant, user-friendly experience. By intelligently parsing the structure and presenting it as form fields, we've made Helm chart and Kubernetes manifest editing accessible to everyone while maintaining the power and flexibility needed by advanced users.

**Status:** ✅ Production Ready
**Version:** 1.0.0
**Last Updated:** 2025-11-03


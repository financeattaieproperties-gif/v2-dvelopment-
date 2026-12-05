# Implementation Plan: UI/UX Improvements for Contract Wizard & Print View

This plan details the visual polish and workflow refinements for the high-stakes legal contract system.

## Phase 1: Visual Polish

### 1. Active Step Highlighting
- **Target**: `src/components/ContractWizard.tsx` (Step Indicators buttons, lines 582-659)
- **Improvement**: Replace the simple background color change with a more distinct active state.
- **Proposed Tailwind Classes**:
    - Active Step: `bg-emerald-700 text-white shadow-lg ring-4 ring-emerald-500/30 scale-105 transition-all duration-300`
    - Inactive Step: `bg-slate-800/60 text-slate-400 hover:bg-slate-700`
    - Completed Step: `bg-slate-800 text-emerald-400 border-l-4 border-emerald-500`

### 2. Dynamic Price Transition
- **Target**: `src/components/ContractWizard.tsx` (Total Price output, lines 985-994)
- **Improvement**: Animate the price and words when `totalPrice` updates.
- **Implementation**:
    - Use a `useEffect` to trigger a local `animate` state when `totalPrice` changes.
    - Wrap the price display in a `div` with `transition-all duration-500`.
    - Apply a pulse or opacity fade: `animate-pulse` for a short duration or `opacity-0` $\rightarrow$ `opacity-100` using a transition class.
    - Example: `<div className={\`transition-all duration-300 \${isUpdating ? 'opacity-50 scale-95' : 'opacity-100 scale-100'}\`}>...</div>`

### 3. Permission Badge Redesign
- **Target**: `src/components/ContractWizard.tsx` (Lines 789-800, 1743-1754)
- **Improvement**: Replace simple lock icons with an elegant pill badge.
- **Proposed Tailwind Classes**:
    - Admin Only: `bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1.5 shadow-sm`
    - Admin Editable: `bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1.5 shadow-sm`
    - Icon: Use `ShieldCheck` for Admin and `Lock` for locked fields.

---

## Phase 2: Workflow Refinement

### 1. Buyer Card Redesign
- **Target**: `src/components/ContractWizard.tsx` (Buyer cards, lines 1147-1366)
- **Proposed Layout**: 'Profile' layout.
    - **Container**: `grid grid-cols-1 lg:grid-cols-12 gap-6`
    - **Left Side (Identity)**: `lg:col-span-3 flex flex-col items-center gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-200`
        - Photo frame remains 3x4 ratio.
        - Add "Buyer Identity" header.
    - **Right Side (Details)**: `lg:col-span-9 grid grid-cols-1 sm:grid-cols-2 gap-4 p-4`
        - Group fields into logical sections (e.g., Legal Identity, Contact, Residence).
- **Transition Improvement**:
    - Wrap the buyer list in a `div` with `transition-all duration-500 ease-in-out`.
    - Use a subtle fade/slide animation when switching between 'Single' and 'Multiple' modes.

### 2. Financial Summary Sticky Bar
- **Target**: `src/components/ContractWizard.tsx` (Step 3, lines 1407-1605)
- **Implementation**:
    - Create a sticky footer: `fixed bottom-0 left-0 right-0 z-40 bg-slate-900/95 backdrop-blur-md text-white p-4 border-t border-slate-700 shadow-2xl`
    - Content:
        - Left: `Total Price: $${totalPrice.toLocaleString()} ${currency}` (Bold, Large)
        - Center: `Area: ${areaSqm}m² | Price/m²: $${pricePerSqm}`
        - Right: `Total Percentage: ${totalPercentage}%` (with color indicator)
    - Ensure the main content has `pb-24` to avoid being hidden by the sticky bar.

### 3. Step Transitions
- **Target**: `src/components/ContractWizard.tsx` (Main form body, lines 663-1890)
- **Implementation**:
    - Use a wrapper `div` for the step content with a conditional animation class.
    - Tailwind classes for slide-in: `animate-in slide-in-from-right-4 duration-300 ease-out fill-mode-forwards`.
    - For RTL support, ensure the direction of the slide is consistent with the language (slide-in from left for Dari).

## Implementation Steps

1. **Component-level refactor**: Introduce a `StepWrapper` component to handle the animations.
2. **Update Header**: Apply new active step styles.
3. **Refine Buyer Card**: Reorganize layout to Profile-style.
4. **Implement Sticky Bar**: Add the summary footer to Step 3.
5. **Add Dynamic Transitions**: Implement the price animation and step transitions.
6. **Polish Badges**: Update all permission indicators to the new pill design.

## Critical Files for Implementation
- `src/components/ContractWizard.tsx`
- `src/components/ContractPrintView.tsx`
EOF`

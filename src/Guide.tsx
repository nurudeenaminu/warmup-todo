import { Icon } from './Icon'

const steps: [Parameters<typeof Icon>[0]['name'], string, string][] = [
  ['door', 'Sign in', 'Create an account with a username or email, or continue with Google or GitHub. Your lists are private to you.'],
  ['tally', 'Make a list', 'Type a name in "New list name" and press Create list. The pen renames it and the shredder deletes it, after asking you first.'],
  ['tally', 'Add and finish items', 'Type into "New item" and press Add. Tick the box when done, and untick it to reopen. Finished items move to the bottom.'],
  ['nib', 'Edit or remove', 'The pen changes an item\'s text. The scissors delete it, and Undo brings it back.'],
  ['hourglass', 'Set due dates', 'Pick a date under an item. Unfinished items past their date are marked Overdue.'],
  ['grip', 'Reorder', 'Drag the three-line grip onto another item, or focus it and press the up or down arrow.'],
  ['boomerang', 'Filter and tidy', 'Show All, Open or Done. Clear completed removes every finished item in that list, with no undo.'],
  ['grip', 'Share a list', 'Open Share on a list you own and add a username or email. That person can view and change its items. Only you can rename, delete or share it.'],
  ['tally', 'Use the keyboard', 'Tab and Shift+Tab move between controls. Enter presses buttons and submits. Space ticks a box. Escape closes a dialog or cancels an edit. Arrow keys move an item when its grip is focused.'],
  ['lamp', 'Change the theme', 'Use the button at the top to switch between light and dark.'],
]

export function Guide() {
  return (
    <main className="guide">
      <h1>How it works</h1>
      <ol>
        {steps.map(([icon, title, text]) => (
          <li key={title}>
            <Icon name={icon} />
            <div><h2>{title}</h2><p>{text}</p></div>
          </li>
        ))}
      </ol>
      <a href="#">Back to the app</a>
    </main>
  )
}

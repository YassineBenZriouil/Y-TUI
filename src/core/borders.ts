/** Border line styles. */
export type BorderStyle = 'single' | 'rounded' | 'double' | 'heavy' | 'dashed' | 'ascii' | 'none';

export interface BorderChars {
  topLeft: string;
  top: string;
  topRight: string;
  right: string;
  bottomRight: string;
  bottom: string;
  bottomLeft: string;
  left: string;
}

export const BORDERS: Readonly<Record<Exclude<BorderStyle, 'none'>, BorderChars>> = {
  single: { topLeft: '┌', top: '─', topRight: '┐', right: '│', bottomRight: '┘', bottom: '─', bottomLeft: '└', left: '│' },
  rounded: { topLeft: '╭', top: '─', topRight: '╮', right: '│', bottomRight: '╯', bottom: '─', bottomLeft: '╰', left: '│' },
  double: { topLeft: '╔', top: '═', topRight: '╗', right: '║', bottomRight: '╝', bottom: '═', bottomLeft: '╚', left: '║' },
  heavy: { topLeft: '┏', top: '━', topRight: '┓', right: '┃', bottomRight: '┛', bottom: '━', bottomLeft: '┗', left: '┃' },
  dashed: { topLeft: '┌', top: '╌', topRight: '┐', right: '╎', bottomRight: '┘', bottom: '╌', bottomLeft: '└', left: '╎' },
  ascii: { topLeft: '+', top: '-', topRight: '+', right: '|', bottomRight: '+', bottom: '-', bottomLeft: '+', left: '|' },
};

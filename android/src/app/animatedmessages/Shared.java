package app.animatedmessages;

import android.content.*;
import android.database.*;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.*;

/** Hands one finished GIF or video to the app the person picked, and to nobody else. */
public class Shared extends ContentProvider {
  static final String AUTHORITY = "app.animatedmessages.shared";
  static File folder(Context c) { return new File(c.getCacheDir(), "share"); }
  private File file(Uri u) throws FileNotFoundException {
    String n = u.getLastPathSegment();
    if (n == null || !n.matches("message-\\d+\\.(gif|mp4)")) throw new FileNotFoundException();
    File f = new File(folder(getContext()), n); if (!f.isFile()) throw new FileNotFoundException(); return f;
  }
  @Override public boolean onCreate() { return true; }
  @Override public String getType(Uri u) { return String.valueOf(u).endsWith(".mp4") ? "video/mp4" : "image/gif"; }
  @Override public ParcelFileDescriptor openFile(Uri u, String mode) throws FileNotFoundException {
    if (!"r".equals(mode)) throw new FileNotFoundException("read only");
    return ParcelFileDescriptor.open(file(u), ParcelFileDescriptor.MODE_READ_ONLY);
  }
  @Override public Cursor query(Uri u, String[] want, String a, String[] b, String c) {
    String[] cols = want == null ? new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE} : want;
    MatrixCursor out = new MatrixCursor(cols, 1);
    try {
      File f = file(u); Object[] row = new Object[cols.length];
      for (int i = 0; i < cols.length; i++) row[i] = OpenableColumns.DISPLAY_NAME.equals(cols[i]) ? f.getName() : OpenableColumns.SIZE.equals(cols[i]) ? (Object) f.length() : "mime_type".equals(cols[i]) ? getType(u) : null;
      out.addRow(row);
    } catch (FileNotFoundException e) { /* nothing to list */ }
    return out;
  }
  @Override public Uri insert(Uri u, ContentValues v) { throw new UnsupportedOperationException(); }
  @Override public int delete(Uri u, String a, String[] b) { throw new UnsupportedOperationException(); }
  @Override public int update(Uri u, ContentValues v, String a, String[] b) { throw new UnsupportedOperationException(); }
}

package com.chinastudyfree.app;

import android.graphics.Canvas;
import android.graphics.ColorFilter;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.PixelFormat;
import android.graphics.Rect;
import android.graphics.drawable.Drawable;

/**
 * 教学卡片的矢量图标（纯 Canvas 绘制，零依赖、零 emoji）。
 *
 * 24×24 设计网格，线性风格，与 icons.tsx 的自绘图标视觉一致：
 * strokeWidth 2、圆头圆角、只用基本几何。
 */
public final class LessonIconDrawable extends Drawable {
    public static final int BOOK = 0;   // 这是什么？
    public static final int KEY = 1;    // 记住这个
    public static final int WARN = 2;   // 容易错
    public static final int BULB = 3;   // 小妙招

    private final Paint paint;
    private final int kind;

    public LessonIconDrawable(int color, int kind) {
        this.kind = kind;
        paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        paint.setColor(color);
        paint.setStyle(Paint.Style.STROKE);
        paint.setStrokeWidth(2f);
        paint.setStrokeCap(Paint.Cap.ROUND);
        paint.setStrokeJoin(Paint.Join.ROUND);
    }

    @Override
    public void draw(Canvas canvas) {
        Rect b = getBounds();
        if (b.width() <= 0 || b.height() <= 0) return;
        float scale = Math.min(b.width(), b.height()) / 24f;
        canvas.save();
        canvas.translate(b.left + (b.width() - 24f * scale) / 2f,
                b.top + (b.height() - 24f * scale) / 2f);
        canvas.scale(scale, scale);
        switch (kind) {
            case BOOK -> drawBook(canvas);
            case KEY -> drawKey(canvas);
            case WARN -> drawWarn(canvas);
            case BULB -> drawBulb(canvas);
            default -> drawBook(canvas);
        }
        canvas.restore();
    }

    /** 打开的书：左右两页 + 书脊 */
    private void drawBook(Canvas c) {
        c.drawRoundRect(2f, 4f, 11.5f, 20f, 1.5f, 1.5f, paint);
        c.drawRoundRect(12.5f, 4f, 22f, 20f, 1.5f, 1.5f, paint);
        c.drawLine(12f, 5f, 12f, 19f, paint);
    }

    /** 钥匙：圆环 + 杆 + 齿 */
    private void drawKey(Canvas c) {
        c.drawCircle(8f, 8f, 4.5f, paint);
        c.drawLine(11.2f, 11.2f, 20f, 20f, paint);
        c.drawLine(16.5f, 16.5f, 19f, 14f, paint);
        c.drawLine(19f, 19f, 21.5f, 16.5f, paint);
    }

    /** 警示三角 + 感叹号 */
    private void drawWarn(Canvas c) {
        Path p = new Path();
        p.moveTo(12f, 3f);
        p.lineTo(22f, 20f);
        p.lineTo(2f, 20f);
        p.close();
        c.drawPath(p, paint);
        c.drawLine(12f, 9f, 12f, 14f, paint);
        c.drawPoint(12f, 17.5f, paint);
    }

    /** 灯泡：圆形灯罩 + 灯座 */
    private void drawBulb(Canvas c) {
        c.drawCircle(12f, 9f, 6f, paint);
        c.drawLine(9f, 16f, 15f, 16f, paint);
        c.drawLine(9.5f, 19f, 14.5f, 19f, paint);
        c.drawLine(11f, 21f, 13f, 21f, paint);
    }

    @Override public void setAlpha(int alpha) { paint.setAlpha(alpha); }
    @Override public void setColorFilter(ColorFilter cf) { paint.setColorFilter(cf); }
    @Override public int getOpacity() { return PixelFormat.TRANSLUCENT; }
}

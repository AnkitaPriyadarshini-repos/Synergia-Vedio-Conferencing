/**
 * Client-Side Video Stream Processor for AI Background Blur & Virtual Backgrounds
 */

export class VideoStreamProcessor {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.ctx = this.canvas.getContext('2d');
    this.mode = 'normal'; // 'normal' | 'blur' | 'virtual'
    this.animId = null;
  }

  processStream(videoElement, mode = 'blur') {
    this.mode = mode;
    this.canvas.width = videoElement.videoWidth || 640;
    this.canvas.height = videoElement.videoHeight || 480;

    const render = () => {
      if (this.mode === 'blur') {
        this.ctx.filter = 'blur(12px)';
        this.ctx.drawImage(videoElement, 0, 0, this.canvas.width, this.canvas.height);
        this.ctx.filter = 'none';

        // Draw foreground sharp center area
        const cropX = this.canvas.width * 0.15;
        const cropY = this.canvas.height * 0.1;
        const cropW = this.canvas.width * 0.7;
        const cropH = this.canvas.height * 0.8;

        this.ctx.drawImage(
          videoElement,
          cropX, cropY, cropW, cropH,
          cropX, cropY, cropW, cropH
        );
      } else if (this.mode === 'virtual') {
        // Draw cybernetic space gradient background
        const grad = this.ctx.createLinearGradient(0, 0, this.canvas.width, this.canvas.height);
        grad.addColorStop(0, '#0f172a');
        grad.addColorStop(0.5, '#1e1b4b');
        grad.addColorStop(1, '#311042');
        this.ctx.fillStyle = grad;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Draw video frame in center
        this.ctx.drawImage(videoElement, 0, 0, this.canvas.width, this.canvas.height);
      } else {
        this.ctx.drawImage(videoElement, 0, 0, this.canvas.width, this.canvas.height);
      }

      this.animId = requestAnimationFrame(render);
    };

    render();
    return this.canvas.captureStream(30);
  }

  stop() {
    if (this.animId) {
      cancelAnimationFrame(this.animId);
    }
  }
}

import Phaser from 'phaser';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  public preload(): void {
    this.load.image('bg_boardroom', 'assets/backgrounds/bg_boardroom.png');
    this.load.image('bg_plaza', 'assets/backgrounds/bg_plaza.png');
    this.load.image('table_boardroom', 'assets/sprites/table_boardroom.png');
    this.load.image('char_conformist', 'assets/sprites/char_conformist.png');
    this.load.image('char_dissenter', 'assets/sprites/char_dissenter.png');
    this.load.image('char_bystander', 'assets/sprites/char_bystander.png');
    this.load.image('char_helper', 'assets/sprites/char_helper.png');
    this.load.image('char_patient', 'assets/sprites/char_patient.png');
  }

  public create(): void {
    const startLab = () => {
      this.scene.start('LabScene');
    };

    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(startLab, startLab);
    } else {
      startLab();
    }
  }
}

import { JsonPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { Api } from '../../api';

@Component({
  selector: 'app-matches',
  imports: [JsonPipe],
  templateUrl: './matches.html',
  styleUrl: './matches.scss',
})
export default class Matches {
  protected readonly api = inject(Api);
}
